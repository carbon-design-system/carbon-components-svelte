<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ series: string; label: string; start: number | null; end: number | null; change: number; points: Array<{ period: string; rank: number; value: number | undefined; datum: T }> } | null} hover Fires when the pointer or keyboard focus moves to another line, and with `null` when it leaves.
   * @event {{ series: string; label: string; start: number | null; end: number | null; change: number; points: Array<{ period: string; rank: number; value: number | undefined; datum: T }>; originalEvent: Event }} select Fires when a line is activated by click, Enter, or Space.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one per series and period.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function. It names the
   * period of a row, such as a year.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let x;

  /**
   * Specify how to read a row's rank: a property name or a function. One is
   * the best. Leave it out to rank by `y`.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let rank = undefined;

  /**
   * Specify the y accessor: a property name or a function. Without a `rank`,
   * the largest value of a period comes first.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let y = undefined;

  /**
   * Specify the series accessor: a property name or a function. Each series
   * is a line.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let series;

  /**
   * Specify how to read the name of a series, where it is not its key.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify the periods in order. Defaults to the order first seen.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let periods = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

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
   * Specify the colors: `"distinct"`, or one of Carbon's categorical
   * palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify how values are written in the table: `Intl.NumberFormat` options
   * or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the width in pixels, or `"auto"` to fill the container.
   * @type {number | "auto"}
   */
  export let width = "auto";

  /** Specify the height of a rank, in pixels */
  export let rowHeight = 32;

  /**
   * Specify how many ranks the chart leaves room for while it has no data, so
   * it keeps its height when the data arrives.
   */
  export let placeholderRows = 4;

  /**
   * Specify the room for the names on each side, in pixels. Defaults to the
   * longest name, and to 40% of the width at most.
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
   * Override the words a screen reader hears, the header of the series in the
   * table, and the label of the change in the tooltip.
   * @type {{ series?: string; rank?: string; up?: string; down?: string; same?: string; change?: string }}
   */
  export let words = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them. `highest` and `lowest`
   * say the largest rise and the largest fall.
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
  import { fitLabel, labelWidth as textWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { changeWords } from "../utils/change-words.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
  } from "../utils/page-colors.js";
  import { onColor } from "../utils/tokens.js";
  import { buildBump, countRanks } from "./bump-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  /** The names of the periods, over the plot. */
  const HEADER = 24;
  const RADIUS = 9;
  const LABEL_GAP = 14;
  /** Dots closer than this leave no line between them. */
  const DOT_ROOM = 30;
  /** The tallest a rank gets when the chart fills the screen. */
  const MAX_ROW = 80;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the line under the pointer or the keys, or -1. */
  let active = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: layoutWidth = width === "auto" ? measured || 640 : width;
  $: xOf = toAccessor(x);
  $: rankOf = rank === undefined ? undefined : toAccessor(rank);
  $: yOf = y === undefined ? undefined : toAccessor(y);
  $: seriesOf = toAccessor(series);
  $: labelOf = label === undefined ? undefined : toAccessor(label);
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: read = { x: xOf, rank: rankOf, y: yOf, series: seriesOf };
  $: ranks = data.length === 0 ? placeholderRows : countRanks(data, read);
  $: row = Math.max(rowHeight, Math.min(MAX_ROW, (room - HEADER) / ranks));
  $: side =
    labelWidth ??
    Math.min(
      layoutWidth * 0.4,
      Math.max(
        0,
        ...data.map(
          (entry, i) =>
            LABEL_GAP + textWidth(String((labelOf ?? seriesOf)(entry, i))),
        ),
        ...data.map((entry, i) => textWidth(String(xOf(entry, i))) / 2),
      ),
    );
  $: pinned = { ...$pageColors, ...colors };
  $: grays = contextColors(data.map(seriesOf), highlight, pinned);
  $: hasGrays = Object.keys(grays).length > 0;
  // Depends on the data and the options only, so hover never lays out again.
  $: bump = buildBump(data, {
    ...read,
    label: labelOf,
    periods,
    width: layoutWidth,
    height: ranks * row,
    labelWidth: side,
    palette,
    colors: { ...pinned, ...grays },
  });
  $: last = bump.periods.length - 1;
  $: step =
    last > 0 ? bump.periods[1].x - bump.periods[0].x : Number.POSITIVE_INFINITY;
  // The first and the last period keep their names, and every nth between.
  $: every = Math.max(
    1,
    Math.ceil(
      (Math.max(0, ...bump.periods.map(({ key }) => textWidth(key))) + 8) /
        step,
    ),
  );
  $: named = bump.periods.filter(
    (_, i) => i === 0 || i === last || (i % every === 0 && last - i >= every),
  );
  // Highlighted lines are drawn last, over the gray ones.
  $: painted = bump.lines
    .map((line, i) => ({ line, i, dots: dotsOf(line, step) }))
    .sort(
      (a, b) =>
        Number(a.line.color !== CONTEXT_COLOR) -
        Number(b.line.color !== CONTEXT_COLOR),
    );
  // The keys go down the names on the right.
  $: order = bump.lines
    .map((line, i) => ({ i, y: line.rightY }))
    .sort((a, b) => a.y - b.y)
    .map(({ i }) => i);
  $: text = {
    series:
      typeof series === "string"
        ? series.charAt(0).toUpperCase() + series.slice(1)
        : "Series",
    rank: "rank",
    up: "up",
    down: "down",
    same: "unchanged",
    change: "Change",
    ...words,
  };
  $: sentences = bump.lines.map((line) => describe(line, text));
  $: tip =
    active >= 0
      ? tipOf(bump.lines[active], text, {
          width: layoutWidth,
          write: formatValue,
        })
      : null;
  $: said = say(bump, summary);
  $: columns = [text.series, ...bump.periods.map(({ key }) => key)];
  $: readTable = () => ({
    columns,
    rows: bump.lines.map((line) => ({
      key: line.key,
      name: line.label,
      cells: bump.periods.map((_, at) => {
        const point = line.points.find((entry) => entry.at === at);
        return point
          ? writeRank(point.rank, point.value, formatValue)
          : "\u2013";
      }),
    })),
  });
  $: readRows = () => ({
    columns,
    rows: bump.lines.map((line) => [
      line.label,
      ...bump.periods.map(
        (_, at) => line.points.find((entry) => entry.at === at)?.rank ?? null,
      ),
    ]),
  });

  /**
   * Every rank, or only the first and the last where dots would touch.
   * @param {import("./bump-geometry.js").BumpLine<T>} line
   * @param {number} apart
   */
  function dotsOf({ points }, apart) {
    return points.filter(
      (_, i) => apart >= DOT_ROOM || i === 0 || i === points.length - 1,
    );
  }

  /**
   * @param {import("./bump-geometry.js").BumpLine<T>} line
   * @param {typeof text} say
   */
  function describe(line, say) {
    const first = line.points[0];
    const final = line.points[line.points.length - 1];
    if (!first) return line.label;
    const moved =
      line.change > 0
        ? `${say.up} ${line.change}`
        : line.change < 0
          ? `${say.down} ${-line.change}`
          : say.same;
    return `${line.label}: ${say.rank} ${first.rank} ${first.period}, ${say.rank} ${final.rank} ${final.period}, ${moved}`;
  }

  /**
   * @param {import("./bump-geometry.js").BumpLine<T>} line
   * @param {typeof text} say
   * @param {{ width: number; write: (value: number) => string }} by
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(
    { label: name, points, change },
    say,
    { width: whole, write },
  ) {
    if (points.length === 0) return null;
    const anchor = points[Math.floor(points.length / 2)];
    const ends =
      points.length > 1 ? [points[0], points[points.length - 1]] : points;
    const sign = change > 0 ? "+" : change < 0 ? "\u2212" : "";
    return {
      x: anchor.x / whole,
      y: [HEADER + anchor.y - LABEL_GAP, HEADER + anchor.y + LABEL_GAP],
      title: name,
      rows: [
        ...ends.map(({ period, rank: place, value }) => ({
          label: period,
          value: writeRank(place, value, write),
        })),
        { label: say.change, value: `${sign}${Math.abs(change)}` },
      ],
    };
  }

  /**
   * @param {number} place
   * @param {number | undefined} value
   * @param {(value: number) => string} write
   */
  function writeRank(place, value, write) {
    return value === undefined ? String(place) : `${place} (${write(value)})`;
  }

  /**
   * @param {import("./bump-geometry.js").Bump<T>} current
   * @param {typeof summary} own
   */
  function say({ lines, periods: shown }, own) {
    const from = shown[0]?.key ?? "";
    const to = shown[shown.length - 1]?.key ?? "";
    const size = (/** @type {number} */ count) =>
      `${count} ${count === 1 ? "line" : "lines"}, ${from} to ${to}.`;
    const spoken = { size, ...(typeof own === "object" && own) };
    const all = changeWords(
      lines.map((line) => ({ name: line.label, change: line.change })),
      {
        write: (places) => `${places} ${places === 1 ? "place" : "places"}`,
        words: spoken,
      },
    );
    return {
      size: spoken.size(lines.length, shown.length, from, to),
      summary: all.size(lines.length, shown.length, from, to),
    };
  }

  /** @param {import("./bump-geometry.js").BumpLine<T>} line */
  function detail(line) {
    return {
      series: line.key,
      label: line.label,
      start: line.start,
      end: line.end,
      change: line.change,
      points: line.points.map(({ period, rank: place, value, datum }) => ({
        period,
        rank: place,
        value,
        datum,
      })),
    };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index >= 0 ? detail(bump.lines[index]) : null);
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const line = bump.lines[index];
    selected = selected === line.key ? null : line.key;
    dispatch("select", { ...detail(line), originalEvent });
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
  empty={bump.lines.length === 0}
  width={layoutWidth}
  height={ranks * row + HEADER}
  active={order.indexOf(active)}
  stops={order.map((i) => sentences[i])}
  size={said.size}
  summary={summary ? said.summary : ""}
  table={readTable}
  read={readRows}
  {tip}
  {...$$restProps}
  on:resize={({ detail: size }) => {
    measured = size.width;
    room = size.height;
  }}
  on:step={({ detail: { index } }) => setActive(order[index] ?? -1)}
  on:select={({ detail: { index, originalEvent } }) =>
    select(order[index], originalEvent)}
>
  <g
    class:bx--viz-traces={true}
    class:bx--viz-traces--thick={true}
    class:bx--viz-traces--emphasis={active >= 0}
  >
    {#each named as period (period.key)}
      <text
        class:bx--viz-traces__period={true}
        x={period.x}
        y={HEADER / 2}
        dy="0.32em"
        text-anchor="middle"
      >
        {period.key}
      </text>
    {/each}
    <g transform="translate(0 {HEADER})">
      {#each bump.ranks as place (place.rank)}
        <line
          class:bx--viz-traces__guide={true}
          x1={bump.x0}
          x2={bump.x1}
          y1={place.y}
          y2={place.y}
        />
      {/each}
      {#each painted as { line, i, dots } (line.key)}
        <!-- The slider of the frame is what a keyboard and a screen reader use. -->
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <g
          class:bx--viz-trace={true}
          class:bx--viz-trace--context={line.color === CONTEXT_COLOR}
          class:bx--viz-trace--active={i === active}
          class:bx--viz-trace--selected={line.key === selected}
          class:bx--viz-trace--strong={i === active ||
            line.key === selected ||
            (hasGrays && !(line.color === CONTEXT_COLOR))}
          style:--bx-viz-color={line.color}
          style:--bx-viz-on={onColor(line.color)}
          on:click={(event) => select(i, event)}
          on:mouseenter={() => setActive(i)}
          on:mouseleave={() => setActive(-1)}
        >
          <path class:bx--viz-trace__hit={true} d={line.d} />
          <path class:bx--viz-trace__line={true} d={line.d} />
          {#each dots as dot (dot.period)}
            <circle
              class:bx--viz-trace__dot={true}
              cx={dot.x}
              cy={dot.y}
              r={RADIUS}
            />
            <text
              class:bx--viz-trace__rank={true}
              x={dot.x}
              y={dot.y}
              dy="0.32em"
              text-anchor="middle"
            >
              {dot.rank}
            </text>
          {/each}
          {#if dots.length > 0}
            <text
              class:bx--viz-trace__name={true}
              x={bump.x0 - LABEL_GAP}
              y={line.leftY}
              dy="0.32em"
              text-anchor="end"
            >
              {fitLabel(line.label, side - LABEL_GAP)}
            </text>
            <text
              class:bx--viz-trace__name={true}
              x={bump.x1 + LABEL_GAP}
              y={line.rightY}
              dy="0.32em"
            >
              {fitLabel(line.label, side - LABEL_GAP)}
            </text>
          {/if}
        </g>
      {/each}
    </g>
  </g>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
