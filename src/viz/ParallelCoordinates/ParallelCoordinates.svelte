<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("./parallel-geometry.js").ParallelItem<T> | null} hover Fires when the pointer or a key moves to another row, and with `null` when it leaves.
   * @event {import("./parallel-geometry.js").ParallelItem<T> & { originalEvent: Event }} select Fires when a row is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ brushes: import("./parallel-geometry.js").ParallelBrushes; data: T[] }} brush Fires when a range changes, with all of them and the rows that are in every one.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one line each.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the measures, one axis each: the names of properties, or objects
   * with a `key` and a `label`, `format` or `domain` of their own.
   * @type {ReadonlyArray<string | import("./parallel-geometry.js").ParallelDimension>}
   */
  export let dimensions = [];

  /**
   * Specify how to read the name of a row. Defaults to its number.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read the series of a row, which sets its color.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let series = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /** Specify the height in pixels, with the names of the axes */
  export let height = 320;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation. A dimension can have
   * its own.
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

  /**
   * Set to `true` to filter the rows by ranges on the axes. Drag along an
   * axis to set one, and press it to clear it.
   */
  export let brushable = false;

  /**
   * Specify the ranges, by the key of a dimension. A row out of one
   * steps back.
   * @type {import("./parallel-geometry.js").ParallelBrushes}
   */
  export let brushes = {};

  /** Set to `true` to make rows selectable */
  export let selectable = false;

  /**
   * Specify the index of the selected row.
   * @type {number | null}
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
   * Override the headers of the names and the series in the table and in the
   * CSV file.
   * @type {{ label?: string; series?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them and for the ranges.
   * @type {boolean | Partial<import("./describe-parallel.js").ParallelWords>}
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
  import { fitLabel, labelWidth } from "../Chart/label-layout.js";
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
  import { pathLine } from "../utils/path-line.js";
  import { plotSpot, pointerTip } from "../utils/pointer-tip.js";
  import ParallelBrushes from "./ParallelBrushes.svelte";
  import { PARALLEL_WORDS } from "./describe-parallel.js";
  import {
    brushStep,
    isInside,
    layoutAxes,
    leastWidth,
    lonePoints,
    nearestLine,
    readMeasures,
    rowPoints,
  } from "./parallel-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  /** Two lines of text above the axes, and one below them. */
  const ABOVE = 40;
  const BELOW = 24;
  /** The radius of a point without a line, which stays in the plot. */
  const DOT = 5;
  /** A longer name is cut, and whole in the tooltip. */
  const LONGEST = 120;
  /** What stands for a missing value. */
  const NONE = "–";

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** The index of the row under the pointer or the keys. */
  let activeRow = -1;
  /** @type {Pick<import("../Chart/context.js").ChartTip, "x" | "y"> | null} */
  let spot = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: labelOf = label === undefined ? undefined : toAccessor(label);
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
  $: words = { ...PARALLEL_WORDS, ...(typeof summary === "object" && summary) };
  $: measures = readMeasures(data, dimensions);
  $: writers = measures.map((measure) =>
    resolveEven(measure.format ?? format, measure.values, effectiveLocale),
  );
  $: write = (/** @type {number} */ axis, /** @type {number} */ amount) =>
    Number.isFinite(amount) ? writers[axis](amount) : NONE;
  $: rangeWriters = measures.map((measure) =>
    resolveEven(
      measure.format ?? format,
      [...measure.domain, brushStep(measure.domain)],
      effectiveLocale,
    ),
  );
  $: texts = measures.map((measure) => {
    const writeEnd = resolveFormat(measure.format ?? format, effectiveLocale);
    return {
      name: fitLabel(measure.label, LONGEST, widthOf),
      ends: [writeEnd(measure.domain[1]), writeEnd(measure.domain[0])],
    };
  });
  $: width = Math.max(
    measured || 640,
    leastWidth(
      texts.map(({ name, ends }) => Math.max(...[name, ...ends].map(widthOf))),
    ),
  );
  $: tall = room || height;
  $: axes = layoutAxes(measures, { width, top: ABOVE, bottom: tall - BELOW });
  // Depends on the data and the size only, so hover and a range never lay the
  // lines out again.
  $: rows = data.map((row, index) => {
    const group = seriesOf ? String(seriesOf(row, index) ?? "") : "";
    const points = rowPoints(measures, axes, index);
    return {
      index,
      name: String(labelOf ? labelOf(row, index) : index + 1),
      series: group,
      color: colorOf(group),
      points,
      d: pathLine(points, { precision: 1 }),
      dots: lonePoints(points)
        .map(({ x, y }) => `M${Math.min(Math.max(x, DOT), width - DOT)},${y}h0`)
        .join(""),
    };
  });
  $: drawn = rows
    .filter((row) => !hiddenKeys.has(row.series))
    .map((row) => ({ ...row, isIn: isInside(measures, brushes, row.index) }))
    // The gray ones go below the others.
    .sort((a, b) => rank(a) - rank(b));
  $: inside = drawn
    .filter(({ isIn }) => isIn)
    .sort((a, b) => a.index - b.index);
  $: active = inside.findIndex(({ index }) => index === activeRow);
  $: hovered = inside[active];
  $: shown = selectable
    ? inside.find(({ index }) => index === selected)
    : undefined;
  $: valuesOf = (/** @type {number} */ index) =>
    measures.map((measure, i) => write(i, measure.values[index]));
  $: stops = inside.map(({ index, name }) =>
    [
      `${name}: ${valuesOf(index)
        .map((amount, i) => `${measures[i].label} ${amount}`)
        .join(", ")}`,
      ...(selectable && index === selected ? [words.selected] : []),
    ].join(", "),
  );
  $: size = `${words.size(drawn.length, measures.length, effectiveLocale)}${
    inside.length < drawn.length
      ? ` ${words.inside(inside.length, drawn.length, effectiveLocale)}`
      : ""
  }`;
  $: columns = [
    headerLabels.label ?? "Name",
    ...(seriesOf ? [headerLabels.series ?? "Series"] : []),
    ...measures.map((measure) => measure.label),
  ];

  /** @param {{ isIn: boolean; color: string | undefined }} row */
  function rank({ isIn, color }) {
    return isIn ? (color === CONTEXT_COLOR ? 1 : 2) : 0;
  }

  /** @param {number} at */
  function itemOf(at) {
    const { index, name, series: group } = inside[at];
    return {
      index,
      label: name,
      series: seriesOf ? group : null,
      datum: data[index],
    };
  }

  /** @param {number} at In the rows that are in every range. */
  function setActive(at) {
    if (at === active) return;
    activeRow = at < 0 ? -1 : inside[at].index;
    dispatch("hover", at < 0 ? null : itemOf(at));
  }

  /** @param {number} at */
  function goTo(at) {
    setActive(at);
    const svg = ref?.querySelector(".bx--viz-chart__svg");
    const point = inside[at]?.points.find(Boolean);
    if (!svg || !point) return;
    const { left, top } = svg.getBoundingClientRect();
    spot = plotSpot(svg, left + point.x, [
      top + point.y - 4,
      top + point.y + 4,
    ]);
  }

  /** @param {MouseEvent & { currentTarget: Element }} event */
  function onMousemove(event) {
    const svg = /** @type {SVGElement} */ (event.currentTarget).ownerSVGElement;
    if (!svg) return;
    const { left, top } = svg.getBoundingClientRect();
    spot = pointerTip(event);
    setActive(
      nearestLine(
        inside.map(({ points }) => points),
        axes,
        event.clientX - left,
        event.clientY - top,
      ),
    );
  }

  /**
   * @param {number} at
   * @param {Event} originalEvent
   */
  function select(at, originalEvent) {
    if (!selectable || at < 0) return;
    const item = itemOf(at);
    selected = selected === item.index ? null : item.index;
    dispatch("select", { ...item, originalEvent });
  }

  /** @param {import("./parallel-geometry.js").ParallelBrushes} next */
  function setBrushes(next) {
    brushes = next;
    dispatch("brush", {
      brushes,
      data: data.filter((_, index) => isInside(measures, next, index)),
    });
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
  empty={data.length === 0 || measures.length === 0}
  scrolls
  {width}
  height={tall}
  {stops}
  {active}
  {size}
  summary={summary
    ? `${size} ${measures
        .map((measure, i) =>
          words.measure(measure.label, texts[i].ends[1], texts[i].ends[0]),
        )
        .join(" ")}`
    : ""}
  tip={hovered && spot
    ? {
        ...spot,
        title: hovered.name,
        rows: valuesOf(hovered.index).map((amount, i) => ({
          label: measures[i].label,
          value: amount,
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
    textColumns: seriesOf ? 2 : 1,
    rows: inside.map(({ index, name, series: group }) => ({
      key: String(index),
      name,
      cells: [...(seriesOf ? [group] : []), ...valuesOf(index)],
    })),
  })}
  read={() => ({
    columns,
    rows: inside.map(({ index, name, series: group }) => [
      name,
      ...(seriesOf ? [group] : []),
      ...measures.map(({ values }) =>
        Number.isFinite(values[index]) ? values[index] : null,
      ),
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
    class:bx--viz-parallel__text={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-parallel--quiet={active >= 0}
    class:bx--viz-parallel--pressable={selectable && active >= 0}
    on:mousemove={onMousemove}
    on:mouseleave={() => setActive(-1)}
    on:click={(event) => select(active, event)}
  >
    <rect class:bx--viz-parallel__area={true} {width} height={tall} />
    {#each drawn as { index, d, dots, color, isIn } (index)}
      <path
        class:bx--viz-parallel__line={true}
        class:bx--viz-parallel__line--out={!isIn}
        style:--bx-viz-color={color}
        {d}
      />
      {#if dots}
        <path
          class:bx--viz-parallel__line={true}
          class:bx--viz-parallel__line--out={!isIn}
          style:--bx-viz-color={color}
          style:stroke-width={7}
          d={dots}
        />
      {/if}
    {/each}
    {#each axes as { x }, i (measures[i].key)}
      {@const anchor =
        axes.length === 1
          ? "middle"
          : i === 0
            ? "start"
            : i === axes.length - 1
              ? "end"
              : "middle"}
      <line
        class:bx--viz-axis__line={true}
        x1={x}
        x2={x}
        y1={ABOVE}
        y2={tall - BELOW}
      />
      {#each [{ y: 8, text: texts[i].name }, { y: ABOVE - 14, text: texts[i].ends[0] }, { y: tall - BELOW + 14, text: texts[i].ends[1] }] as { y, text } (y)}
        <text
          class:bx--viz-parallel__text={true}
          class:bx--viz-parallel__text--name={y === 8}
          {x}
          {y}
          dy="0.32em"
          text-anchor={anchor}>{text}</text
        >
      {/each}
    {/each}
    {#each [shown, hovered] as row, i (i === 0 ? "selected" : "hovered")}
      {#if row}
        <path
          class:bx--viz-parallel__line={true}
          class:bx--viz-parallel__line--selected={i === 0}
          class:bx--viz-parallel__line--active={i === 1}
          style:--bx-viz-color={row.color}
          d={row.d}
        />
        {#if row.dots}
          <path
            class:bx--viz-parallel__line={true}
            class:bx--viz-parallel__line--selected={i === 0}
            class:bx--viz-parallel__line--active={i === 1}
            style:--bx-viz-color={row.color}
            style:stroke-width={2 * DOT}
            d={row.dots}
          />
        {/if}
      {/if}
    {/each}
  </g>
  <svelte:fragment slot="over">
    {#if brushable}
      <ParallelBrushes
        {measures}
        {axes}
        {brushes}
        {words}
        write={(axis, value) => rangeWriters[axis](value)}
        {width}
        height={tall}
        top={ABOVE}
        bottom={tall - BELOW}
        count={inside.length}
        total={drawn.length}
        locale={effectiveLocale}
        on:change={({ detail }) => setBrushes(detail)}
      />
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
