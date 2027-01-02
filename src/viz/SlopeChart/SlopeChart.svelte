<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ series: string; label: string; from: number; to: number; change: number; direction: "up" | "down" | "flat"; fromDatum: T; toDatum: T } | null} hover Fires when the pointer or keyboard focus moves to another line, and with `null` when it leaves.
   * @event {{ series: string; label: string; from: number; to: number; change: number; direction: "up" | "down" | "flat"; fromDatum: T; toDatum: T; originalEvent: Event }} select Fires when a line is activated by click, Enter, or Space.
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
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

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
   * Specify the two periods to compare, in order. Defaults to the first two
   * in the data.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let periods = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify what colors a line: nothing, whether it went the good way or the
   * bad one, or its series.
   * @type {"none" | "direction" | "series"}
   */
  export let colorBy = "none";

  /**
   * Specify which direction is good. `"down"` suits cost and latency.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Specify the series that matter. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify a fixed color per series key, for `colorBy="series"` and
   * `highlight`.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the colors of `colorBy="series"`: `"distinct"`, or one of
   * Carbon's categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /** Set to `true` to start the scale at zero */
  export let zero = false;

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

  /** Specify the height of the chart, in pixels */
  export let height = 288;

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
   * Override the column headers of the table.
   * @type {{ series?: string; change?: string }}
   */
  export let headerLabels = {};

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
    SINGLE_COLOR,
  } from "../utils/page-colors.js";
  import { vizColor } from "../utils/tokens.js";
  import { buildSlope } from "./slope-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  /** The names of the periods, over the columns. */
  const HEADER = 24;
  /** Keeps the dots and the names of the outer lines in the drawing. */
  const PAD = 8;
  const LABEL_GAP = 10;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the line under the pointer or the keys, or -1. */
  let active = -1;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: layoutWidth = width === "auto" ? measured || 640 : width;
  $: chartHeight = room || height;
  $: xOf = toAccessor(x);
  $: yOf = toAccessor(y);
  $: seriesOf = toAccessor(series);
  $: labelOf = label === undefined ? undefined : toAccessor(label);
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: names = data.map((row, i) => String((labelOf ?? seriesOf)(row, i)));
  $: side =
    labelWidth ??
    Math.min(
      // Both sides leave the lines four tenths of the chart.
      layoutWidth * 0.3,
      Math.max(
        0,
        ...data.map(
          (row, i) =>
            LABEL_GAP +
            textWidth(`${names[i]} ${formatValue(Number(yOf(row, i)))}`),
        ),
        ...data.map((row, i) => textWidth(String(xOf(row, i))) / 2),
      ),
    );
  $: pinned = { ...$pageColors, ...colors };
  // Depends on the data and the options only, so hover never lays out again.
  $: slope = buildSlope(data, {
    x: xOf,
    y: yOf,
    series: seriesOf,
    label: labelOf,
    periods,
    width: layoutWidth,
    height: chartHeight - HEADER - PAD * 2,
    labelWidth: side,
    zero,
    palette,
    colors: pinned,
  });
  $: grays = contextColors(
    slope.lines.map((line) => line.key),
    highlight,
    pinned,
  );
  $: hasGrays = Object.keys(grays).length > 0;
  $: lineColors = slope.lines.map((line) =>
    colorOf(line, { colorBy, positive, grays }),
  );
  // Highlighted lines are drawn last, over the gray ones.
  $: painted = slope.lines
    .map((line, i) => ({ line, i }))
    .sort(
      (a, b) =>
        Number(grays[a.line.key] !== CONTEXT_COLOR) -
        Number(grays[b.line.key] !== CONTEXT_COLOR),
    );
  // The keys go down the first column.
  $: order = slope.lines
    .map((line, i) => ({ i, y: line.leftY }))
    .sort((a, b) => a.y - b.y)
    .map(({ i }) => i);
  $: headers = {
    series:
      typeof series === "string"
        ? series.charAt(0).toUpperCase() + series.slice(1)
        : "Series",
    change: "Change",
    ...headerLabels,
  };
  $: sentences = slope.lines.map((line) =>
    describe(line, slope.periods, formatValue),
  );
  $: tip =
    active >= 0
      ? tipOf(slope.lines[active], slope, {
          change: headers.change,
          width: layoutWidth,
          write: formatValue,
        })
      : null;
  $: said = say(slope, summary, formatValue, effectiveLocale);
  $: columns = [headers.series, ...slope.periods, headers.change];
  $: readTable = () => ({
    columns,
    rows: slope.lines.map((line) => ({
      key: line.key,
      name: line.label,
      cells: [
        formatValue(line.from),
        formatValue(line.to),
        writeChange(line.change, formatValue),
      ],
    })),
  });
  $: readRows = () => ({
    columns,
    rows: slope.lines.map(({ label: name, from, to, change }) => [
      name,
      from,
      to,
      change,
    ]),
  });

  /**
   * The name, cut to the room its value leaves.
   * @param {string} name
   * @param {string} value
   * @param {number} width
   */
  function fitName(name, value, width) {
    const taken = textWidth(`${name} ${value}`) - textWidth(name);
    return fitLabel(name, width - LABEL_GAP - taken);
  }

  /**
   * @param {number} change
   * @param {(value: number) => string} write
   */
  function writeChange(change, write) {
    const sign = change > 0 ? "+" : change < 0 ? "\u2212" : "";
    return `${sign}${write(Math.abs(change))}`;
  }

  /**
   * @param {import("./slope-geometry.js").SlopeLine<T>} line
   * @param {[string, string]} between
   * @param {(value: number) => string} write
   */
  function describe(line, [from, to], write) {
    return `${line.label}: ${write(line.from)} ${from}, ${write(line.to)} ${to}, ${writeChange(line.change, write)}`;
  }

  /**
   * @param {import("./slope-geometry.js").SlopeLine<T>} line
   * @param {import("./slope-geometry.js").Slope<T>} current
   * @param {{ change: string; width: number; write: (value: number) => string }} by
   * @returns {import("../Chart/context.js").ChartTip}
   */
  function tipOf(line, { x0, periods: [from, to] }, by) {
    // Between the columns, clear of the first half of the line.
    const middle = (line.y1 + line.y2) / 2;
    return {
      x: x0 / by.width,
      y: [
        HEADER + Math.min(line.y1, middle),
        HEADER + PAD * 2 + Math.max(line.y1, middle),
      ],
      title: line.label,
      rows: [
        { label: from, value: by.write(line.from) },
        { label: to, value: by.write(line.to) },
        { label: by.change, value: writeChange(line.change, by.write) },
      ],
    };
  }

  /**
   * @param {import("./slope-geometry.js").SlopeLine<T>} line
   * @param {{ colorBy: "none" | "direction" | "series"; positive: "up" | "down"; grays: Record<string, string> }} by
   */
  function colorOf(line, by) {
    if (by.grays[line.key] === CONTEXT_COLOR) return CONTEXT_COLOR;
    if (by.colorBy === "direction") {
      if (line.direction === "flat") return CONTEXT_COLOR;
      return vizColor(line.direction === by.positive ? "success" : "error");
    }
    return (
      by.grays[line.key] ??
      (by.colorBy === "series" ? line.color : SINGLE_COLOR)
    );
  }

  /**
   * @param {import("./slope-geometry.js").Slope<T>} current
   * @param {typeof summary} words
   * @param {(value: number) => string} write
   * @param {string | undefined} by
   */
  function say({ lines, periods: [from, to] }, words, write, by) {
    const size = (/** @type {number} */ count) =>
      `${count.toLocaleString(by)} ${count === 1 ? "line" : "lines"}, ${from} to ${to}.`;
    const spoken = { size, ...(typeof words === "object" && words) };
    const all = changeWords(
      lines.map((line) => ({ name: line.label, change: line.change })),
      {
        write,
        words: spoken,
      },
    );
    return {
      size: spoken.size(lines.length, lines.length, from, to),
      summary: all.size(lines.length, lines.length, from, to),
    };
  }

  /** @param {import("./slope-geometry.js").SlopeLine<T>} line */
  function detail(line) {
    return {
      series: line.key,
      label: line.label,
      from: line.from,
      to: line.to,
      change: line.change,
      direction: line.direction,
      fromDatum: line.fromDatum,
      toDatum: line.toDatum,
    };
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index >= 0 ? detail(slope.lines[index]) : null);
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const line = slope.lines[index];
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
  empty={slope.lines.length === 0}
  width={layoutWidth}
  height={chartHeight}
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
  <g class:bx--viz-traces={true} class:bx--viz-traces--emphasis={active >= 0}>
    {#each [{ end: "from", name: slope.periods[0], at: slope.x0 }, { end: "to", name: slope.periods[1], at: slope.x1 }] as { end, name, at } (end)}
      <text
        class:bx--viz-traces__period={true}
        x={at}
        y={HEADER / 2}
        dy="0.32em"
        text-anchor="middle"
      >
        {name}
      </text>
      <line
        class:bx--viz-traces__guide={true}
        x1={at}
        x2={at}
        y1={HEADER}
        y2={chartHeight}
      />
    {/each}
    <g transform="translate(0 {HEADER + PAD})">
      {#each painted as { line, i } (line.key)}
        <!-- The slider of the frame is what a keyboard and a screen reader use. -->
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <g
          class:bx--viz-trace={true}
          class:bx--viz-trace--context={grays[line.key] === CONTEXT_COLOR}
          class:bx--viz-trace--active={i === active}
          class:bx--viz-trace--selected={line.key === selected}
          class:bx--viz-trace--strong={i === active ||
            line.key === selected ||
            (hasGrays && !(grays[line.key] === CONTEXT_COLOR))}
          style:--bx-viz-color={lineColors[i]}
          on:click={(event) => select(i, event)}
          on:mouseenter={() => setActive(i)}
          on:mouseleave={() => setActive(-1)}
        >
          <line
            class:bx--viz-trace__hit={true}
            x1={slope.x0}
            y1={line.y1}
            x2={slope.x1}
            y2={line.y2}
          />
          <line
            class:bx--viz-trace__line={true}
            x1={slope.x0}
            y1={line.y1}
            x2={slope.x1}
            y2={line.y2}
          />
          <circle
            class:bx--viz-trace__dot={true}
            cx={slope.x0}
            cy={line.y1}
            r="4"
          />
          <circle
            class:bx--viz-trace__dot={true}
            cx={slope.x1}
            cy={line.y2}
            r="4"
          />
          <text
            class:bx--viz-trace__name={true}
            x={slope.x0 - LABEL_GAP}
            y={line.leftY}
            dy="0.32em"
            text-anchor="end"
          >
            {`${fitName(line.label, formatValue(line.from), side)} `}<tspan
              class:bx--viz-trace__value={true}>{formatValue(line.from)}</tspan
            >
          </text>
          <text
            class:bx--viz-trace__name={true}
            x={slope.x1 + LABEL_GAP}
            y={line.rightY}
            dy="0.32em"
          >
            <tspan class:bx--viz-trace__value={true}
              >{formatValue(line.to)}</tspan
            >{` ${fitName(line.label, formatValue(line.to), side)}`}
          </text>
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
