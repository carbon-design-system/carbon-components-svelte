<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ axis: string; points: Array<{ series: string; value: number | null }> } | null} hover Fires when the pointer or a key moves to another axis, and with `null` when it leaves.
   * @event {{ axis: string; points: Array<{ series: string; value: number | null }>; originalEvent: Event }} select Fires when an axis is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one for each series on each axis. Rows of the same
   * series on the same axis are summed.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the axis from a row: a property name or a function.
   * The first one is at the top, and the others go on clockwise.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let axis;

  /**
   * Specify how to read the value from a row: a property name or a function.
   * All axes have the same scale, from zero at the center.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify how to read the series from a row. Each has a color and a shape
   * of its own.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let series = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the diameter of the web in pixels. A narrower place makes it
   * smaller, and not its text.
   */
  export let diameter = 240;

  /**
   * Specify the value at the ends of the axes. Defaults to a round value that
   * all the others fit in.
   * @type {number | undefined}
   */
  export let max = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the colors of the series: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per series.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the series that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Set to `false` to hide the legend, which shows and hides the series */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Series";

  /**
   * Specify the hidden series. The last one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /** Set to `true` to make axes selectable */
  export let selectable = false;

  /**
   * Specify the name of the selected axis.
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
   * Override the header of the axes in the table and in the CSV file.
   * @type {{ axis?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("./describe-radar.js").RadarWords>}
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
  import { labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveEven } from "../utils/even-format.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import {
    colorGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
    pinnedColor,
    SINGLE_COLOR,
  } from "../utils/page-colors.js";
  import { plotSpot, pointerTip } from "../utils/pointer-tip.js";
  import { describeRadar, RADAR_WORDS } from "./describe-radar.js";
  import {
    layoutRings,
    layoutShape,
    layoutWeb,
    nearestAxis,
    radarMax,
    readRadar,
  } from "./radar-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  /** From the middle of a name to the tooltip above or below it. */
  const TO_TIP = 12;
  /** Half of the distance between two lines of a name. */
  const HALF_LINE = 8;
  /** What the table says where a series has no value. */
  const NONE = "–";

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  let active = -1;
  /** @type {Pick<import("../Chart/context.js").ChartTip, "x" | "y" | "away"> | null} */
  let spot = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: seriesOf = series === undefined ? undefined : toAccessor(series);
  $: keys = seriesOf ? listGroups(data, seriesOf) : [];
  $: pinned = { ...$pageColors, ...colors };
  $: groupColors = colorGroups(keys, palette, {
    ...pinned,
    ...contextColors(keys, highlight, pinned),
  });
  $: colorOf = (/** @type {string} */ key) =>
    groupColors.get(key) ?? pinnedColor(pinned, key, SINGLE_COLOR);
  $: hiddenKeys = new Set(hidden.map(String));
  $: values = readRadar(data, {
    axis: toAccessor(axis),
    value: toAccessor(value),
    series: seriesOf ?? (() => "Value"),
  });
  $: visible = values.series.filter(({ key }) => !hiddenKeys.has(key));
  $: top = max && max > 0 ? max : radarMax(visible);
  // Depends on the data and the size only, so hover never lays it out again.
  $: web = layoutWeb(values.axes, {
    widthOf,
    width: measured || 640,
    radius: (room > 0 ? Math.max(diameter, room - 64) : diameter) / 2,
  });
  $: rings = layoutRings(web, top);
  $: shapes = visible
    .map((entry) => ({
      key: entry.key,
      color: colorOf(entry.key),
      ...layoutShape(web, entry.values, top),
    }))
    // The gray ones go below the others.
    .sort(
      (a, b) =>
        Number(a.color !== CONTEXT_COLOR) - Number(b.color !== CONTEXT_COLOR),
    );
  // An axis can go while the pointer is on it.
  $: if (active >= values.axes.length) active = -1;
  $: writeLevel = resolveFormat(format, effectiveLocale);
  $: writeValue = resolveEven(
    format,
    values.series.flatMap((entry) => entry.values),
    effectiveLocale,
  );
  $: write = (/** @type {number | null} */ amount) =>
    amount === null ? NONE : writeValue(amount);
  $: words = { ...RADAR_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeRadar({ ...values, series: visible }, write, words);
  $: stops = values.axes.map((name, i) =>
    [
      `${name}: ${visible
        .map((entry) =>
          seriesOf
            ? `${entry.key} ${write(entry.values[i])}`
            : write(entry.values[i]),
        )
        .join(", ")}`,
      ...(selectable && name === selected ? [words.selected] : []),
    ].join(", "),
  );
  $: columns = [
    headerLabels.axis ?? "Measure",
    ...visible.map(({ key }) => key),
  ];

  /** @param {number} index */
  function detail(index) {
    return {
      axis: values.axes[index],
      points: visible.map((entry) => ({
        series: entry.key,
        value: entry.values[index],
      })),
    };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index < 0 ? null : detail(index));
  }

  /** @param {number} index */
  function goTo(index) {
    setActive(index);
    const svg = ref?.querySelector(".bx--viz-chart__svg");
    if (!svg || index < 0) return;
    const { left, top: above } = svg.getBoundingClientRect();
    const { x, anchor, labelY } = web.axes[index];
    spot = {
      ...plotSpot(svg, left + x, [
        above + labelY - TO_TIP,
        above + labelY + TO_TIP,
      ]),
      away: [
        anchor === "start" ? 1 : anchor === "end" ? -1 : 0,
        labelY < web.cy ? -1 : 1,
      ],
    };
  }

  /** @param {MouseEvent & { currentTarget: Element }} event */
  function onMousemove(event) {
    const svg = /** @type {SVGElement} */ (event.currentTarget).ownerSVGElement;
    if (!svg) return;
    const { left, top: above } = svg.getBoundingClientRect();
    spot = pointerTip(event);
    setActive(nearestAxis(web, event.clientX - left, event.clientY - above));
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (!selectable || index < 0) return;
    const name = values.axes[index];
    selected = selected === name ? null : name;
    dispatch("select", { ...detail(index), originalEvent });
  }

  /**
   * @param {string} key
   * @param {boolean} isolate
   */
  function toggle(key, isolate) {
    const next = toggleHidden(keys, hidden, key, isolate);
    hidden = next.hidden;
    for (const change of next.changes) dispatch("legend:toggle", change);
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
  {errorText}
  {emptyText}
  empty={values.axes.length === 0}
  scrolls
  width={web.width}
  height={values.axes.length > 0 ? web.height : diameter}
  {stops}
  {active}
  size={described.size}
  summary={summary ? described.summary : ""}
  tip={active >= 0 && spot
    ? {
        ...spot,
        title: values.axes[active],
        rows: visible.map((entry) => ({
          label: entry.key,
          value: write(entry.values[active]),
          color: colorOf(entry.key),
        })),
      }
    : null}
  groups={legend && keys.length > 1
    ? keys.map((key) => ({
        key,
        label: key,
        color: groupColors.get(key) ?? "",
        hidden: hiddenKeys.has(key),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    rows: values.axes.map((name, i) => ({
      key: name,
      name,
      cells: visible.map((entry) => write(entry.values[i])),
    })),
  })}
  read={() => ({
    columns,
    rows: values.axes.map((name, i) => [
      name,
      ...visible.map((entry) => entry.values[i]),
    ]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:step={({ detail: { index } }) => goTo(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <text
    class:bx--viz-radar__text={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-radar--selectable={selectable}
    on:mousemove={onMousemove}
    on:mouseleave={() => setActive(-1)}
    on:click={(event) => select(active, event)}
  >
    <rect
      class:bx--viz-radar__area={true}
      width={web.width}
      height={web.height}
    />
    {#each rings as ring (ring.value)}
      <path class:bx--viz-radar__line={true} d={ring.d} />
    {/each}
    {#each web.axes as { x, y, labelX, labelY, anchor, lines }, i (values.axes[i])}
      {@const isSelected = selectable && values.axes[i] === selected}
      <line
        class:bx--viz-radar__line={true}
        class:bx--viz-radar__line--active={i === active}
        class:bx--viz-radar__line--selected={isSelected}
        x1={web.cx}
        y1={web.cy}
        x2={x}
        y2={y}
      />
      {#each lines as text, line (`${line} ${text}`)}
        <text
          class:bx--viz-radar__text={true}
          class:bx--viz-radar__text--active={i === active || isSelected}
          x={labelX}
          y={labelY + (2 * line - lines.length + 1) * HALF_LINE}
          dy="0.32em"
          text-anchor={anchor}>{text}</text
        >
      {/each}
    {/each}
    {#each shapes as shape (shape.key)}
      <g style:--bx-viz-color={shape.color}>
        {#if shape.area}
          <path class:bx--viz-radar__shape={true} d={shape.area} />
        {/if}
        <path class:bx--viz-radar__series={true} d={shape.line} />
      </g>
    {/each}
    {#each shapes as shape (shape.key)}
      {#each shape.points as point, i (values.axes[i])}
        {#if point}
          <circle
            class:bx--viz-radar__point={true}
            style:--bx-viz-color={shape.color}
            cx={point.x}
            cy={point.y}
            r={i === active ? 5 : 3.5}
          />
        {/if}
      {/each}
    {/each}
    {#each rings as { value: level, label: place } (level)}
      {#if place}
        <text
          class:bx--viz-radar__text={true}
          class:bx--viz-radar__text--scale={true}
          x={place.x}
          y={place.y}
          dy="0.32em"
          text-anchor="middle">{writeLevel(level)}</text
        >
      {/if}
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
