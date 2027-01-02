<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ series: string; label: string; count: number; median: number | null; peak: number | null; rows: ReadonlyArray<T> } | null} hover Fires when the pointer or keyboard focus moves to another row, and with `null` when it leaves.
   * @event {{ series: string; label: string; count: number; median: number | null; peak: number | null; rows: ReadonlyArray<T>; originalEvent: Event }} select Fires when a row is activated by click, Enter, or Space.
   */

  /** @restProps {figure} */

  /**
   * Specify the data, one entry per value.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function. It reads the
   * value.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let x;

  /**
   * Specify the series accessor: a property name or a function. Each series
   * is a row.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let series;

  /**
   * Specify how to read the name of a series, where it is not its key.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify the order of the rows: as the data has them, or by median.
   * @type {"none" | "median"}
   */
  export let order = "none";

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /** Specify the title of the value axis */
  export let xTitle = "";

  /**
   * Specify what colors a row: nothing, or its series.
   * @type {"none" | "series"}
   */
  export let colorBy = "none";

  /**
   * Specify the series that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify a fixed color per series key.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the colors of `colorBy="series"`: `"distinct"`, or one of
   * Carbon's categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify how far around a value the curve counts others, in units of the
   * data. More is smoother. Every row uses the same. Defaults to what suits
   * the data.
   * @type {number | undefined}
   */
  export let bandwidth = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the width in pixels, or `"auto"` to fill the container.
   * @type {number | "auto"}
   */
  export let width = "auto";

  /** Specify the height of a row, in pixels */
  export let rowHeight = 36;

  /** Specify how far a ridge may rise into the row above, as a part of a row */
  export let overlap = 0.8;

  /**
   * Specify how many rows the chart leaves room for while it has no data, so
   * it keeps its height when the data arrives.
   */
  export let placeholderRows = 4;

  /**
   * Specify the room for the names, in pixels. Defaults to the longest name,
   * and to 40% of the width at most.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /**
   * Specify the selected series, as its key.
   * @type {string | null}
   */
  export let selected = null;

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
   * Override the column headers of the table, which a screen reader also hears
   * in each row.
   * @type {{ series?: string; count?: string; median?: string; peak?: string }}
   */
  export let headerLabels = {};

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

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import ChartValueAxis from "../Chart/ChartValueAxis.svelte";
  import { fitLabel, labelWidth as textWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat, sameDecimals } from "../utils/format-compact.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
    pinnedColor,
    SINGLE_COLOR,
  } from "../utils/page-colors.js";
  import { decimalsOf, medianWords } from "../utils/spread.js";
  import { ticks } from "../utils/ticks.js";
  import { categoricalColors } from "../utils/tokens.js";
  import { measureRidges, placeRidges } from "./ridgeline-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  const AXIS = 24;
  const TITLE = 20;
  /** Between the last row and the labels of the axis. */
  const FOOT = 4;
  const LABEL_GAP = 8;
  /** Half of the last label of the axis stands past the plot. */
  const END = 16;
  /** The tallest a row gets when the chart fills the screen. */
  const MAX_ROW = 96;
  const DOT = 3;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the row under the pointer or the keys, or -1. */
  let active = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: layoutWidth = width === "auto" ? measured || 640 : width;
  $: xOf = toAccessor(x);
  $: write = resolveFormat(format, effectiveLocale);
  $: digits = decimalsOf(data.map(xOf));
  // A median lies between two values, with a decimal they don't have.
  $: writeEven = resolveFormat(sameDecimals(format, digits), effectiveLocale);
  $: writeValue = (/** @type {number | null} */ value) =>
    value === null ? "\u2013" : writeEven(Number(value.toFixed(digits)));
  // Depends on neither the width nor the hover, as the curves are the
  // costly part.
  $: curves = measureRidges(data, {
    x: xOf,
    series: toAccessor(series),
    label: label === undefined ? undefined : toAccessor(label),
    order,
    bandwidth,
  });
  $: ridges = curves.ridges;
  $: count = ridges.length || placeholderRows;
  $: foot = FOOT + AXIS + (xTitle ? TITLE : 0);
  $: row = Math.max(
    rowHeight,
    Math.min(MAX_ROW, (room - foot) / (count + overlap)),
  );
  $: bottom = row * (count + overlap) + FOOT;
  $: side =
    labelWidth ??
    Math.min(
      layoutWidth * 0.4,
      Math.max(0, ...ridges.map((ridge) => LABEL_GAP + textWidth(ridge.label))),
    );
  $: plotWidth = Math.max(40, layoutWidth - side - END);
  $: placed = placeRidges(curves, {
    width: plotWidth,
    rowHeight: row,
    overlap,
  });
  $: axisTicks = ticks(...curves.domain).map((value) => ({
    value,
    x:
      ((value - curves.domain[0]) / (curves.domain[1] - curves.domain[0])) *
      plotWidth,
  }));
  $: pinned = { ...$pageColors, ...colors };
  $: grays = contextColors(
    ridges.map((ridge) => ridge.key),
    highlight,
    pinned,
  );
  $: palettes = categoricalColors(ridges.length, palette);
  $: rowColors = ridges.map(
    ({ key }, i) =>
      grays[key] ??
      pinnedColor(
        pinned,
        key,
        colorBy === "series" ? palettes[i] : SINGLE_COLOR,
      ),
  );
  $: headers = {
    series:
      typeof series === "string"
        ? series.charAt(0).toUpperCase() + series.slice(1)
        : "Series",
    count: "Count",
    median: "Median",
    peak: "Peak",
    ...headerLabels,
  };
  $: stats = ridges.map((ridge) => statsOf(ridge, headers, writeValue));
  $: sentences = ridges.map(
    (ridge, i) =>
      `${ridge.label}: ${stats[i].map(({ label: name, value }) => `${name} ${value}`).join(", ")}`,
  );
  $: tip =
    active >= 0
      ? {
          x: (side + (placed[active].median?.x ?? plotWidth / 2)) / layoutWidth,
          y: /** @type {[number, number]} */ ([
            placed[active].median?.y ?? placed[active].y - row,
            placed[active].y,
          ]),
          title: ridges[active].label,
          rows: stats[active],
        }
      : null;
  $: said = say(ridges, summary, writeValue);
  $: columns = [headers.series, headers.median, headers.peak, headers.count];
  $: readTable = () => ({
    columns,
    rows: ridges.map((ridge) => ({
      key: ridge.key,
      name: ridge.label,
      cells: [
        writeValue(ridge.median),
        writeValue(ridge.peak),
        String(ridge.count),
      ],
    })),
  });
  $: readRows = () => ({
    columns,
    rows: ridges.map((ridge) => [
      ridge.label,
      roundTo(ridge.median, digits),
      roundTo(ridge.peak, digits),
      ridge.count,
    ]),
  });

  /**
   * What is known about a row: under five values it has no peak.
   * @param {typeof ridges[number]} ridge
   * @param {typeof headers} names
   * @param {(value: number | null) => string} writeOne
   */
  function statsOf({ median, peak, count: size }, names, writeOne) {
    return [
      ...(median === null
        ? []
        : [{ label: names.median, value: writeOne(median) }]),
      ...(peak === null ? [] : [{ label: names.peak, value: writeOne(peak) }]),
      { label: names.count, value: String(size) },
    ];
  }

  /**
   * @param {number | null} value
   * @param {number} decimals
   */
  function roundTo(value, decimals) {
    return value === null ? null : Number(value.toFixed(decimals));
  }

  /**
   * @param {typeof ridges} all
   * @param {typeof summary} own
   * @param {(value: number) => string} writeMedian
   */
  function say(all, own, writeMedian) {
    const from = all[0]?.label ?? "";
    const to = all[all.length - 1]?.label ?? "";
    const known = all.flatMap(({ label: name, median }) =>
      median === null ? [] : [{ x: name, median }],
    );
    const words = typeof own === "object" ? own : undefined;
    return {
      size: medianWords([], { write: writeMedian, words }).size(
        1,
        all.length,
        from,
        to,
      ),
      summary: medianWords(known, { write: writeMedian, words }).size(
        1,
        all.length,
        from,
        to,
      ),
    };
  }

  /** @param {typeof ridges[number]} ridge */
  function detail(ridge) {
    return {
      series: ridge.key,
      label: ridge.label,
      count: ridge.count,
      median: ridge.median,
      peak: ridge.peak,
      rows: ridge.rows,
    };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index >= 0 ? detail(ridges[index]) : null);
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const ridge = ridges[index];
    selected = selected === ridge.key ? null : ridge.key;
    dispatch("select", { ...detail(ridge), originalEvent });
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
  empty={ridges.length === 0}
  width={layoutWidth}
  height={bottom - FOOT + foot}
  {active}
  {tip}
  stops={sentences}
  size={said.size}
  summary={summary ? said.summary : ""}
  table={readTable}
  read={readRows}
  {...$$restProps}
  on:resize={({ detail: size }) => {
    measured = size.width;
    room = size.height;
  }}
  on:step={({ detail: { index } }) => setActive(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
>
  <g transform="translate({side} 0)">
    <ChartValueAxis
      ticks={axisTicks}
      {write}
      top={row * overlap}
      {bottom}
      title={xTitle}
      width={plotWidth}
    />
    <!-- Down the rows, so each ridge stands in front of the one above. -->
    {#each ridges as ridge, i (ridge.key)}
      {@const { y, area, line, median, dots } = placed[i]}
      <!-- The slider of the frame is what a keyboard and a screen reader use. -->
      <!-- svelte-ignore a11y-click-events-have-key-events -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <g
        class:bx--viz-ridge={true}
        style:--bx-viz-color={rowColors[i]}
        on:click={(event) => select(i, event)}
        on:mouseenter={() => setActive(i)}
        on:mouseleave={() => setActive(-1)}
      >
        <rect
          class:bx--viz-ridge__hit={true}
          x={-side}
          y={y - row}
          width={layoutWidth}
          height={row}
        />
        <text
          class:bx--viz-axis__label={true}
          class:bx--viz-axis__label--strong={i === active ||
            ridge.key === selected ||
            (grays[ridge.key] ?? CONTEXT_COLOR) !== CONTEXT_COLOR}
          x={-LABEL_GAP}
          {y}
          dy="-0.2em"
          text-anchor="end"
        >
          {fitLabel(ridge.label, side - LABEL_GAP)}
        </text>
        {#if median}
          <!-- Hides the ridge behind, also while this one is dimmed. -->
          <path class:bx--viz-ridge__cover={true} d={area} />
        {/if}
        <line
          class:bx--viz-grid__line={true}
          x1="0"
          x2={plotWidth}
          y1={y}
          y2={y}
        />
        <g
          class:bx--viz-slot={true}
          class:bx--viz-slot--dimmed={active >= 0 && active !== i}
          class:bx--viz-slot--selected={ridge.key === selected}
        >
          {#if median}
            <path class:bx--viz-ridge__area={true} d={area} />
            <path class:bx--viz-ridge__curve={true} d={line} />
            <line
              class:bx--viz-ridge__median={true}
              x1={median.x}
              x2={median.x}
              y1={y}
              y2={median.y}
            />
          {/if}
          {#each dots as dot (dot.index)}
            <circle
              class:bx--viz-ridge__dot={true}
              cx={dot.x}
              cy={y - DOT}
              r={DOT}
            />
          {/each}
        </g>
      </g>
    {/each}
  </g>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
