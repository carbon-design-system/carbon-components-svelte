<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ x: number; points: ReadonlyArray<{ series: string; value: number | null }> } | null} hover Fires when the pointer or the keys move to another x, and with `null` when they leave.
   * @event {{ x: number; points: ReadonlyArray<{ series: string; value: number | null }>; originalEvent: Event }} select Fires when an x is activated by click, Enter, or Space.
   */

  /** @restProps {figure} */

  /**
   * Specify the data, one entry per series and x.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function. It reads a `Date`
   * or a number.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the series accessor: a property name or a function. Each series
   * is a row.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let series = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /** Specify how many layers each series is cut into */
  export let bands = 3;

  /**
   * Specify the value that fills every layer. Defaults to the largest one,
   * rounded up.
   * @type {number | undefined}
   */
  export let max = undefined;

  /**
   * Specify the hue.
   * @type {import("../utils/tokens.js").VizSequentialHue}
   */
  export let hue = "blue";

  /**
   * Specify the hue of values below zero.
   * @type {import("../utils/tokens.js").VizSequentialHue}
   */
  export let negativeHue = "purple";

  /**
   * Specify the series that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Set to `false` to hide the legend, which says what the darkest color is */
  export let legend = true;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Set to `true` to write times in UTC */
  export let utc = false;

  /**
   * Specify the width in pixels, or `"auto"` to fill the container.
   * @type {number | "auto"}
   */
  export let width = "auto";

  /** Specify the height of a row, in pixels */
  export let rowHeight = 28;

  /**
   * Specify how many rows the chart leaves room for while it has no data, so
   * it keeps its height when the data arrives.
   */
  export let placeholderRows = 4;

  /**
   * Specify the room for the names, in pixels. Defaults to the longest name,
   * and to 40% of the width at most. Charts with the same room share one time
   * axis.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /**
   * Specify the selected x. A time is in milliseconds.
   * @type {number | null}
   */
  export let selected = null;

  /**
   * Share the hovered x with every chart that has the same id.
   * @type {string | undefined}
   */
  export let syncId = undefined;

  /**
   * Set to `true` to show a toolbar with a data table view and downloads,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount } from "svelte";
  import { useId } from "../../utils/id-scope.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import ChartTooltipRow from "../Chart/ChartTooltipRow.svelte";
  import { fitLabel, labelWidth as textWidth } from "../Chart/label-layout.js";
  import { thinLabels } from "../Chart/model.js";
  import { joinSync } from "../Chart/sync.js";
  import { estimateTooltipSize } from "../Chart/tooltip-placement.js";
  import { toAccessor } from "../utils/accessor.js";
  import { sequentialColor } from "../utils/color-scale.js";
  import { describeChart, SUMMARY_WORDS } from "../utils/describe.js";
  import { numberWriter, resolveFormat } from "../utils/format-compact.js";
  import { bisectNearest, halfSampleInterval } from "../utils/nearest-point.js";
  import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
  import { ticks } from "../utils/ticks.js";
  import { momentFormat, timeAxis } from "../utils/time-ticks.js";
  import { createTooltipTiming } from "../utils/tooltip-timing.js";
  import { foldSeries, readHorizon } from "./horizon-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const clipId = useId("ccs-viz-horizon");
  const timing = createTooltipTiming(150, {
    onHide: () => setActive(-1),
    onUnpin: () => setActive(-1),
  });
  const { shown } = timing;

  const ROW_GAP = 4;
  const AXIS = 24;
  const LABEL_GAP = 8;
  /** Where the plot of a `Chart` ends too, so the times line up. */
  const END = 16;
  /** The tallest a row gets when the chart fills the screen. */
  const MAX_ROW = 96;
  const MISSING = "\u2013";

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the x under the pointer or the keys, or -1. */
  let active = -1;
  /**
   * The x another chart is at, where this one may have no value.
   * @type {number | null}
   */
  let shared = null;
  /**
   * What moved it there last.
   * @type {"pointer" | "touch" | "keyboard" | "sync"}
   */
  let origin = "pointer";

  /** @type {ReturnType<typeof joinSync> | null} */
  let channel = null;
  let mounted = false;

  /**
   * @param {[number, number]} domain
   * @param {number} space
   * @param {(value: number) => number} toX
   * @param {(value: number) => string} say
   */
  function numberAxis(domain, space, toX, say) {
    const marks = ticks(...domain, Math.max(2, Math.round(space / 90))).map(
      (value) => ({ value, x: toX(value), label: say(value) }),
    );
    // A digit is about 1px wider than the average glyph `thinLabels` counts on.
    const digits = Math.max(0, ...marks.map((mark) => mark.label.length));
    const kept = thinLabels(
      marks.map((mark) => mark.x),
      marks.map((mark) => mark.label),
      LABEL_GAP + digits,
    );
    return marks.filter((_, index) => kept[index]);
  }

  onMount(() => {
    mounted = true;
    return () => {
      channel?.leave();
      timing.destroy();
    };
  });

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: if (mounted) join(syncId);

  $: layoutWidth = width === "auto" ? measured || 640 : width;
  $: write = resolveFormat(format, effectiveLocale);
  $: writeValue = (/** @type {number | null} */ value) =>
    value === null ? MISSING : write(value);
  // Depends on neither the width nor the hover.
  $: horizon = readHorizon(data, {
    x: toAccessor(x),
    y: toAccessor(y),
    series: series === undefined ? undefined : toAccessor(series),
    bands,
    max,
  });
  $: count = horizon.series.length || placeholderRows;
  $: row = Math.max(
    rowHeight,
    Math.min(MAX_ROW, (room - AXIS) / count - ROW_GAP),
  );
  $: bottom = count * (row + ROW_GAP);
  $: side =
    labelWidth ??
    Math.min(
      layoutWidth * 0.4,
      Math.max(
        END,
        ...horizon.series.map(({ key }) => LABEL_GAP + textWidth(key)),
      ),
    );
  $: plotWidth = Math.max(40, layoutWidth - side - END);
  $: span = horizon.domain[1] - horizon.domain[0];
  $: map = (/** @type {number} */ at) =>
    span > 0 ? ((at - horizon.domain[0]) / span) * plotWidth : plotWidth / 2;
  $: rows = horizon.series.map((entry) =>
    foldSeries(entry, {
      top: horizon.top,
      bands: horizon.bands,
      height: row,
      map,
    }),
  );
  $: writeNumber = numberWriter(effectiveLocale);
  $: axisTicks = horizon.timed
    ? timeAxis(horizon.domain, plotWidth, {
        measure: textWidth,
        locale: effectiveLocale,
        utc,
      })
    : numberAxis(horizon.domain, plotWidth, map, writeNumber);
  $: writeX = horizon.timed
    ? momentFormat(span, effectiveLocale, { utc })
    : writeNumber;
  $: grays = contextColors(
    horizon.series.map(({ key }) => key),
    highlight,
  );
  $: colorOf = (/** @type {number} */ level) =>
    sequentialColor(
      Math.abs(level) / horizon.bands,
      level > 0 ? hue : negativeHue,
      { minStep: 2 },
    );
  $: levels = Array.from(
    { length: horizon.bands * (horizon.signed ? 2 : 1) },
    (_, i) =>
      horizon.signed && i < horizon.bands
        ? i - horizon.bands
        : i + 1 - (horizon.signed ? horizon.bands : 0),
  );
  $: steps = levels.map((level) => ({
    label: stepName(level, horizon.top / horizon.bands, write),
    color: colorOf(level),
  }));

  $: at = shared ?? (active >= 0 ? horizon.xs[active] : undefined);
  $: selectedAt =
    selected !== null &&
    selected >= horizon.domain[0] &&
    selected <= horizon.domain[1]
      ? map(selected)
      : null;
  $: points =
    shared === null
      ? at === undefined
        ? []
        : pointsAt(horizon, at)
      : pointsNear(horizon, shared);
  $: tooltipRows = points.map(({ series: name, value }) => ({
    label: name,
    value: writeValue(value),
    color: value === null ? "" : colorOf(levelOf(value, horizon)),
  }));
  $: heading = at === undefined ? "" : writeX(at);
  $: tooltipX = side + (at === undefined ? 0 : map(at));
  $: flipped =
    tooltipX > layoutWidth * 0.6 &&
    tooltipX - estimateTooltipSize(heading, tooltipRows).width - 12 >= 0;
  $: hasTooltip =
    shared === null
      ? at !== undefined
      : points.some(({ value }) => value !== null);
  $: timing.settle(hasTooltip, origin);
  // Only the stop the keys are at is read, so only that one is written.
  $: stops = horizon.xs.map((_, i) =>
    i === active
      ? `${heading}: ${tooltipRows.map(({ label, value }) => `${label} ${value}`).join(", ")}`
      : "",
  );
  $: words = typeof summary === "object" ? summary : undefined;
  $: said = summary
    ? describeChart(horizon.series, {
        xLabel: writeX,
        yValue: write,
        words,
        locale: effectiveLocale,
      })
    : "";
  $: size =
    horizon.xs.length > 0
      ? { ...SUMMARY_WORDS, ...words }.size(
          horizon.series.length,
          horizon.xs.length,
          writeX(horizon.domain[0]),
          writeX(horizon.domain[1]),
          effectiveLocale,
        )
      : "";
  $: columns = [
    typeof x === "string" ? x.charAt(0).toUpperCase() + x.slice(1) : "x",
    ...horizon.series.map(({ key }) => key),
  ];
  $: readTable = () => ({
    columns,
    rows: horizon.xs.map((value) => ({
      key: String(value),
      name: writeX(value),
      cells: pointsAt(horizon, value).map((point) => writeValue(point.value)),
    })),
  });
  $: readRows = () => ({
    columns,
    rows: horizon.xs.map((value) => [
      horizon.timed ? new Date(value).toISOString() : value,
      ...pointsAt(horizon, value).map((point) => point.value),
    ]),
  });

  /**
   * What a color stands for, in an image without a ramp.
   * @param {number} level
   * @param {number} step
   * @param {(value: number) => string} say
   */
  function stepName(level, step, say) {
    const low = level > 0 ? level - 1 : level;
    return `${say(low * step)} to ${say((low + 1) * step)}`;
  }

  /**
   * The layer a value ends in.
   * @param {number} value
   * @param {{ top: number; bands: number }} scale
   */
  function levelOf(value, { top, bands: layers }) {
    const level = Math.ceil((Math.abs(value) / top) * layers);
    return (value < 0 ? -1 : 1) * Math.max(1, Math.min(layers, level));
  }

  /**
   * @param {import("./horizon-geometry.js").Horizon} source
   * @param {number} value
   */
  function pointsAt(source, value) {
    return source.series.map(({ key, at: values }) => {
      const amount = values.get(value);
      return {
        series: key,
        value: amount === undefined || Number.isNaN(amount) ? null : amount,
      };
    });
  }

  /**
   * The values close enough to an x of another chart to stand for it.
   * @param {import("./horizon-geometry.js").Horizon} source
   * @param {number} value
   */
  function pointsNear(source, value) {
    return source.series.map(({ key, xs, ys }) => {
      const index = bisectNearest(xs, value);
      const isNear = Math.abs(xs[index] - value) <= halfSampleInterval(xs);
      return {
        series: key,
        value: isNear && !Number.isNaN(ys[index]) ? ys[index] : null,
      };
    });
  }

  /** @param {string | undefined} id */
  function join(id) {
    channel?.leave();
    channel = id
      ? joinSync(id, (message) => {
          if (message.kind !== "hover") return;
          // The tooltip waits as the other chart's does.
          follow(message.x, message.shown ? "sync" : "pointer");
        })
      : null;
  }

  /**
   * Go where another chart is.
   * @param {number | null} value
   * @param {typeof origin} by
   */
  function follow(value, by) {
    const [start, end] = horizon.domain;
    if (value === null || value < start || value > end) {
      setActive(-1, by, true);
      return;
    }
    origin = by;
    if (value === shared) return;
    shared = value;
    // Where the keys go on from.
    active = bisectNearest(horizon.xs, value);
    dispatch("hover", { x: value, points: pointsNear(horizon, value) });
  }

  /**
   * @param {number} index
   * @param {typeof origin} [by]
   * @param {boolean} [quiet] Whether another chart moved it.
   */
  function setActive(index, by = origin, quiet = false) {
    origin = by;
    if (index === active && shared === null) return;
    shared = null;
    active = index;
    const value = index >= 0 ? horizon.xs[index] : null;
    if (!quiet)
      channel?.publish({ kind: "hover", x: value, shown: value !== null });
    dispatch(
      "hover",
      value === null ? null : { x: value, points: pointsAt(horizon, value) },
    );
  }

  /**
   * @param {PointerEvent & { currentTarget: SVGRectElement }} event
   */
  function onPointerMove(event) {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    const part = (event.clientX - box.left) / box.width;
    const touch = event.pointerType !== "mouse";
    timing.enter();
    setActive(
      bisectNearest(horizon.xs, horizon.domain[0] + part * span),
      touch ? "touch" : "pointer",
    );
    // A finger lifts to read. A press outside lets go.
    if (touch) {
      timing.settle(true, "touch");
      timing.pin();
    }
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (index < 0) return;
    const value = horizon.xs[index];
    selected = selected === value ? null : value;
    dispatch("select", {
      x: value,
      points: pointsAt(horizon, value),
      originalEvent,
    });
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  empty={horizon.series.length === 0}
  width={layoutWidth}
  height={bottom + AXIS}
  {active}
  {stops}
  {size}
  summary={said}
  table={readTable}
  read={readRows}
  ramp={legend
    ? {
        from: write(horizon.signed ? -horizon.top : 0),
        to: write(horizon.top),
        steps,
      }
    : null}
  {...$$restProps}
  on:resize={({ detail }) => {
    measured = detail.width;
    room = detail.height;
  }}
  on:step={({ detail: { index } }) => setActive(index, "keyboard")}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
>
  <defs>
    <clipPath id={clipId}>
      <rect width={plotWidth} height={row} />
    </clipPath>
  </defs>
  <g transform="translate({side} 0)">
    {#each horizon.series as { key }, i (key)}
      <g transform="translate(0 {i * (row + ROW_GAP)})">
        <rect
          class:bx--viz-horizon__track={true}
          width={plotWidth}
          height={row}
        />
        <g clip-path="url(#{clipId})">
          {#each rows[i] as { level, d } (level)}
            <path
              class:bx--viz-horizon__band={true}
              {d}
              style:--bx-viz-color={grays[key] === CONTEXT_COLOR
                ? CONTEXT_COLOR
                : colorOf(level)}
              fill-opacity={grays[key] === CONTEXT_COLOR
                ? Math.abs(level) / horizon.bands
                : undefined}
            />
          {/each}
        </g>
        <text
          class:bx--viz-axis__label={true}
          class:bx--viz-axis__label--strong={(grays[key] ?? CONTEXT_COLOR) !==
            CONTEXT_COLOR}
          x={-LABEL_GAP}
          y={row / 2}
          dy="0.32em"
          text-anchor="end">{fitLabel(key, side - LABEL_GAP)}</text
        >
      </g>
    {/each}
    <line
      class:bx--viz-axis__line={true}
      x1="0"
      x2={plotWidth}
      y1={bottom}
      y2={bottom}
    />
    {#each axisTicks as { value, x: tickX, label } (value)}
      <text
        class:bx--viz-axis__label={true}
        x={tickX}
        y={bottom + 16}
        text-anchor="middle">{label}</text
      >
    {/each}
    {#if selectedAt !== null}
      <line
        class:bx--viz-horizon__selected={true}
        x1={selectedAt}
        x2={selectedAt}
        y1="0"
        y2={bottom}
      />
    {/if}
    {#if at !== undefined}
      <line
        class:bx--viz-ruler={true}
        x1={map(at)}
        x2={map(at)}
        y1="0"
        y2={bottom}
      />
    {/if}
    <!-- The slider of the frame is what a keyboard and a screen reader use. -->
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <rect
      class:bx--viz-horizon__hit={true}
      width={plotWidth}
      height={bottom}
      use:timing.track
      on:pointerdown={onPointerMove}
      on:pointermove={onPointerMove}
      on:pointerleave={timing.leave}
      on:click={(event) => select(active, event)}
    />
  </g>
  <svelte:fragment slot="over">
    {#if at !== undefined && hasTooltip && $shown}
      <div
        class:bx--viz-chart-tooltip={true}
        class:bx--viz-chart-tooltip--flipped={flipped}
        aria-hidden="true"
        style:--bx-viz-before="{tooltipX}px"
        style:--bx-viz-after="{layoutWidth - tooltipX}px"
        style:left="{(tooltipX / layoutWidth) * 100}%"
        style:top="0"
      >
        <div class:bx--viz-chart-tooltip__title={true}>{heading}</div>
        {#each tooltipRows as { label, value, color } (label)}
          <ChartTooltipRow {label} {value} {color} indent />
        {/each}
      </div>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
