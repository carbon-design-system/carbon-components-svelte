<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ label: string; estimate: number; lo: number | null; hi: number | null; weight: number | null; clear: boolean; datum: T; index: number } | null} hover Fires when the pointer or keyboard focus moves to another row, and with `null` when it leaves.
   * @event {{ label: string; estimate: number; lo: number | null; hi: number | null; weight: number | null; clear: boolean; datum: T; index: number; originalEvent: Event }} select Fires when a row is activated by click, Enter, or Space.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one per trial, study or segment.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the name of a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let label;

  /**
   * Specify how to read the estimate of a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let estimate;

  /**
   * Specify how to read the low end of the range: a property name or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let lo;

  /**
   * Specify how to read the high end of the range: a property name or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let hi;

  /**
   * Specify how to read the weight of a row, such as its sample size. The area
   * of its marker follows it.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let weight = undefined;

  /**
   * Specify the estimate of all rows together, drawn as a diamond in a row of
   * its own.
   * @type {{ estimate: number; lo: number; hi: number; label?: string } | null}
   */
  export let overall = null;

  /**
   * Specify the value of no effect, drawn as a line: 0 for a difference, 1 for
   * a ratio. A row whose range holds it has an open marker.
   * @type {number | undefined}
   */
  export let nullValue = undefined;

  /**
   * Specify the scale. On `"log"`, twice and half are the same distance from
   * 1, which suits a ratio.
   * @type {"linear" | "log"}
   */
  export let scale = "linear";

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the rows that matter, by their label. The rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * Every row has as many decimals as the most exact one.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the width in pixels, or `"auto"` to fill the container.
   * @type {number | "auto"}
   */
  export let width = "auto";

  /** Specify the height of a row, in pixels */
  export let rowHeight = 32;

  /**
   * Specify how many rows the chart leaves room for while it has no data, so
   * it keeps its height when the data arrives.
   */
  export let placeholderRows = 4;

  /**
   * Specify the room for the names, in pixels. Defaults to the longest name,
   * and to 40% of the width at most, or less where the plot needs the room.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /**
   * Specify the room for the written values, in pixels, or `0` to leave them
   * out. Defaults to what they need. In less, only the estimate is written,
   * as in a chart whose plot would get under 160 pixels.
   * @type {number | undefined}
   */
  export let valueWidth = undefined;

  /**
   * Specify the selected row, as its label.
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
   * Override the words: the column headers of the table, the name of the
   * `overall` row, the range in the tooltip and what stands between its ends,
   * and what a screen reader hears about the value of no effect.
   * @type {{ row?: string; estimate?: string; range?: string; lo?: string; hi?: string; weight?: string; overall?: string; to?: string; clear?: (value: string) => string; crosses?: (value: string) => string }}
   */
  export let words = {};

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
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import ChartValueAxis from "../Chart/ChartValueAxis.svelte";
  import { fitLabel, labelWidth as textWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { replaceSummary, SUMMARY_WORDS } from "../utils/describe.js";
  import { resolveFormat, sameDecimals } from "../utils/format-compact.js";
  import {
    CONTEXT_COLOR,
    contextColors,
    getPageColors,
    pinnedColor,
    SINGLE_COLOR,
  } from "../utils/page-colors.js";
  import { decimalsOf } from "../utils/spread.js";
  import { placeForest, readForest } from "./forest-geometry.js";

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  const AXIS = 24;
  const GAP = 8;
  /** For a name of wide letters, as its width is an estimate. */
  const SLACK = 4;
  /** Between the estimate and its range. */
  const VALUE_GAP = 20;
  /** The least a plot gets before a range or a part of a name goes. */
  const LEAST_PLOT = 160;
  const LEAST_NAME = 48;
  /** The tallest a row gets when the chart fills the screen. */
  const MAX_ROW = 64;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the row under the pointer or the keys, or -1. */
  let active = -1;
  let isOverallHovered = false;

  $: layoutWidth = width === "auto" ? measured || 640 : width;
  $: rows = readForest(data, {
    label: toAccessor(label),
    estimate: toAccessor(estimate),
    lo: toAccessor(lo),
    hi: toAccessor(hi),
    weight: weight === undefined ? undefined : toAccessor(weight),
    nullValue,
  });
  $: pooled =
    overall &&
    rows.length > 0 &&
    [overall.estimate, overall.lo, overall.hi].every(Number.isFinite)
      ? overall
      : null;
  $: text = {
    row:
      typeof label === "string"
        ? label.charAt(0).toUpperCase() + label.slice(1)
        : "Row",
    estimate: "Estimate",
    range: "Range",
    lo: "Low",
    hi: "High",
    weight: "Weight",
    overall: "Overall",
    to: "to",
    clear: (/** @type {string} */ value) => `excludes ${value}`,
    crosses: (/** @type {string} */ value) => `includes ${value}`,
    ...words,
  };
  $: pooledName = pooled?.label ?? text.overall;
  $: bounds = [...rows, ...(pooled ? [pooled] : [])].flatMap((row) => [
    row.lo,
    row.estimate,
    row.hi,
  ]);
  $: writeTick = signed(resolveFormat(format, locale), format);
  $: writeValue = signed(
    resolveFormat(sameDecimals(format, decimalsOf(bounds)), locale),
    format,
  );
  $: writeWeight = resolveFormat(undefined, locale);

  $: count = rows.length + (pooled ? 1 : 0) || placeholderRows;
  $: row = Math.max(rowHeight, Math.min(MAX_ROW, (room - AXIS) / count));
  $: longest = Math.min(
    layoutWidth * 0.4,
    Math.max(
      0,
      ...rows.map((entry) => textWidth(entry.label) + SLACK),
      pooled ? textWidth(pooledName) + SLACK : 0,
    ),
  );
  $: estimateRoom = Math.max(
    0,
    ...bounds.map((value) =>
      value === null ? 0 : textWidth(writeValue(value)),
    ),
  );
  $: rangeRoom = Math.max(
    0,
    ...rows.map((entry) => textWidth(writeRange(entry, writeValue, text.to))),
    pooled ? textWidth(writeRange(pooled, writeValue, text.to)) : 0,
  );
  $: fullRoom = estimateRoom + VALUE_GAP + rangeRoom;
  $: valueRoom =
    valueWidth ??
    (besideValues(layoutWidth, fullRoom) - (labelWidth ?? longest) >= LEAST_PLOT
      ? fullRoom
      : estimateRoom);
  $: hasRange = valueRoom >= fullRoom;
  $: side =
    labelWidth ??
    Math.min(
      longest,
      Math.max(LEAST_NAME, besideValues(layoutWidth, valueRoom) - LEAST_PLOT),
    );
  $: plotWidth = Math.max(40, besideValues(layoutWidth, valueRoom) - side);
  // Depends on the data and the options only, so hover never lays out again.
  $: forest = placeForest(rows, {
    overall: pooled,
    nullValue,
    scale,
    width: plotWidth,
    rowHeight: row,
  });
  $: grays = contextColors(
    rows.map((entry) => entry.key),
    highlight,
    $pageColors,
  );
  $: sentences = rows.map((entry) =>
    describe(entry.label, entry, entry.clear, { nullValue, text, writeValue }),
  );
  $: pooledSentence = pooled
    ? describe(pooledName, pooled, forest.isOverallClear, {
        nullValue,
        text,
        writeValue,
      })
    : "";
  $: tip = tipOf(
    active >= 0 ? rows[active] : isOverallHovered ? pooled : null,
    active >= 0 ? forest.rows[active] : forest.overall,
    {
      text,
      pooledName,
      row,
      left: side + GAP,
      width: layoutWidth,
      writeValue,
      writeWeight,
    },
  );
  $: said = say(rows, summary, { pooledSentence, writeValue });
  $: columns = [
    text.row,
    text.estimate,
    text.lo,
    text.hi,
    ...(weight === undefined ? [] : [text.weight]),
  ];
  $: readRows = () => ({
    columns,
    rows: [
      ...rows.map((entry) => [
        entry.label,
        entry.estimate,
        entry.lo,
        entry.hi,
        ...(weight === undefined ? [] : [entry.weight]),
      ]),
      ...(pooled
        ? [
            [
              pooledName,
              pooled.estimate,
              pooled.lo,
              pooled.hi,
              ...(weight === undefined ? [] : [null]),
            ],
          ]
        : []),
    ],
  });
  $: readTable = () => ({
    columns,
    rows: readRows().rows.map(([name, ...values], i) => ({
      key: rows[i]?.key ?? "overall:",
      name: String(name),
      cells: values.map((value, at) =>
        value === null
          ? "\u2013"
          : (at === 3 ? writeWeight : writeValue)(Number(value)),
      ),
    })),
  });

  /**
   * A minus sign as wide as the plus, where `Intl` writes a hyphen.
   * @param {(value: number) => string} write
   * @param {typeof format} own
   * @returns {(value: number) => string}
   */
  function signed(write, own) {
    if (typeof own === "function") return write;
    return (value) => write(value).replace("-", "\u2212");
  }

  /**
   * What the names and the plot share.
   * @param {number} width
   * @param {number} values
   */
  function besideValues(width, values) {
    return width - GAP * 3 - (values > 0 ? values + GAP : 0);
  }

  /**
   * @param {typeof rows[number] | typeof pooled | undefined} entry
   * @param {{ x: number; y: number } | null | undefined} at
   * @param {{ text: typeof text; pooledName: string; row: number; left: number; width: number; writeValue: (value: number) => string; writeWeight: (value: number) => string }} by
   * @returns {import("../Chart/context.js").ChartTip | null}
   */
  function tipOf(entry, at, by) {
    if (!entry || !at) return null;
    const range = writeRange(entry, by.writeValue, by.text.to);
    const load = "weight" in entry ? entry.weight : null;
    return {
      x: (by.left + at.x) / by.width,
      y: [at.y - by.row / 2, at.y + by.row / 2],
      title: "weight" in entry ? entry.label : by.pooledName,
      rows: [
        { label: by.text.estimate, value: by.writeValue(entry.estimate) },
        ...(range ? [{ label: by.text.range, value: range }] : []),
        ...(load === null
          ? []
          : [{ label: by.text.weight, value: by.writeWeight(load) }]),
      ],
    };
  }

  /**
   * @param {{ lo: number | null; hi: number | null }} range
   * @param {(value: number) => string} write
   * @param {string} to
   */
  function writeRange(range, write, to) {
    if (range.lo === null && range.hi === null) return "";
    const [from, until] = [range.lo, range.hi].map((value) =>
      value === null ? "?" : write(value),
    );
    return `${from} ${to} ${until}`;
  }

  /**
   * @param {string} name
   * @param {{ estimate: number; lo: number | null; hi: number | null }} entry
   * @param {boolean} clear
   * @param {{ nullValue: number | undefined; text: typeof text; writeValue: (value: number) => string }} by
   */
  function describe(name, entry, clear, by) {
    const range = writeRange(entry, by.writeValue, by.text.to);
    const parts = [`${name}: ${by.writeValue(entry.estimate)}`];
    if (range) parts.push(range);
    if (range && by.nullValue !== undefined) {
      const at = String(by.nullValue);
      parts.push(clear ? by.text.clear(at) : by.text.crosses(at));
    }
    return parts.join(", ");
  }

  /**
   * @param {typeof rows} all
   * @param {typeof summary} own
   * @param {{ pooledSentence: string; writeValue: (value: number) => string }} by
   */
  function say(all, own, by) {
    const words = {
      ...SUMMARY_WORDS,
      size: (/** @type {number} */ _series, /** @type {number} */ rowCount) =>
        `${rowCount} ${rowCount === 1 ? "row" : "rows"}.`,
      ...(typeof own === "object" && own),
    };
    const sorted = [...all].sort((a, b) => a.estimate - b.estimate);
    const low = sorted[0];
    const high = sorted[sorted.length - 1];
    const from = all[0]?.label ?? "";
    const to = all[all.length - 1]?.label ?? "";
    return {
      size: words.size(1, all.length, from, to),
      summary: replaceSummary(words, [
        high !== undefined &&
          words.highest(by.writeValue(high.estimate), high.label),
        low !== high && words.lowest(by.writeValue(low.estimate), low.label),
        by.pooledSentence && `${by.pooledSentence}.`,
      ]).size(1, all.length, from, to),
    };
  }

  /** @param {typeof rows[number]} entry */
  function detail(entry) {
    const { key: _key, ...rest } = entry;
    return rest;
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", index >= 0 ? detail(rows[index]) : null);
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const entry = rows[index];
    selected = selected === entry.key ? null : entry.key;
    dispatch("select", { ...detail(entry), originalEvent });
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
  empty={rows.length === 0}
  width={layoutWidth}
  height={count * row + AXIS}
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
  {#each rows as { key }, i (key)}
    {#if i === active || key === selected}
      <rect
        class:bx--viz-forest__band={true}
        class:bx--viz-forest__band--selected={key === selected}
        x="0"
        y={i * row}
        width={layoutWidth}
        height={row}
      />
    {/if}
  {/each}
  <g transform="translate({side + GAP} 0)">
    <ChartValueAxis
      ticks={forest.ticks}
      write={writeTick}
      bottom={forest.height}
    />
    {#if forest.nullX !== null}
      <line
        class:bx--viz-axis__line={true}
        x1={forest.nullX}
        x2={forest.nullX}
        y1="0"
        y2={forest.height}
      />
    {/if}
  </g>
  {#each rows as entry, i (entry.key)}
    {@const { x, x0, x1, y, size } = forest.rows[i]}
    <!-- The slider of the frame is what a keyboard and a screen reader use. -->
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <g
      class:bx--viz-forest__row={true}
      class:bx--viz-forest__row--clear={entry.clear}
      style:--bx-viz-color={grays[entry.key] ??
        pinnedColor($pageColors, entry.key, SINGLE_COLOR)}
      on:click={(event) => select(i, event)}
      on:mouseenter={() => setActive(i)}
      on:mouseleave={() => setActive(-1)}
    >
      <rect
        class:bx--viz-forest__hit={true}
        x="0"
        y={y - row / 2}
        width={layoutWidth}
        height={row}
      />
      <text
        class:bx--viz-axis__label={true}
        class:bx--viz-axis__label--strong={entry.key === selected ||
          (grays[entry.key] ?? CONTEXT_COLOR) !== CONTEXT_COLOR}
        x={side}
        {y}
        dy="0.32em"
        text-anchor="end"
      >
        {fitLabel(entry.label, side - SLACK)}
      </text>
      <g transform="translate({side + GAP} 0)">
        {#if x0 !== null || x1 !== null}
          <path
            class:bx--viz-forest__range={true}
            d={`M${x0 ?? x},${y}H${x1 ?? x}${x0 === null ? "" : `M${x0},${y - 4}v8`}${x1 === null ? "" : `M${x1},${y - 4}v8`}`}
          />
        {/if}
        <rect
          class:bx--viz-forest__marker={true}
          x={x - size / 2}
          y={y - size / 2}
          width={size}
          height={size}
        />
      </g>
      {#if valueRoom > 0}
        <text
          class:bx--viz-axis__label={true}
          class:bx--viz-forest__estimate={true}
          x={layoutWidth - GAP - valueRoom + estimateRoom}
          {y}
          dy="0.32em"
          text-anchor="end"
        >
          {writeValue(entry.estimate)}
        </text>
        {#if hasRange}
          <text
            class:bx--viz-axis__label={true}
            x={layoutWidth - GAP}
            {y}
            dy="0.32em"
            text-anchor="end"
          >
            {writeRange(entry, writeValue, text.to)}
          </text>
        {/if}
      {/if}
    </g>
  {/each}
  {#if pooled}
    {@const y = (rows.length + 0.5) * row}
    <!-- The summary says it to a screen reader. -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <g
      on:mouseenter={() => (isOverallHovered = true)}
      on:mouseleave={() => (isOverallHovered = false)}
    >
      <rect
        class:bx--viz-forest__hit={true}
        x="0"
        y={y - row / 2}
        width={layoutWidth}
        height={row}
      />
      <line
        class:bx--viz-axis__line={true}
        x1="0"
        x2={layoutWidth}
        y1={y - row / 2}
        y2={y - row / 2}
      />
      <text
        class:bx--viz-axis__label={true}
        class:bx--viz-axis__label--strong={true}
        x={side}
        {y}
        dy="0.32em"
        text-anchor="end"
      >
        {fitLabel(pooledName, side - SLACK)}
      </text>
      <path
        class:bx--viz-forest__diamond={true}
        class:bx--viz-forest__diamond--clear={forest.isOverallClear}
        transform="translate({side + GAP} 0)"
        d={forest.diamond}
      />
      {#if valueRoom > 0}
        <text
          class:bx--viz-axis__label={true}
          class:bx--viz-axis__label--strong={true}
          x={layoutWidth - GAP - valueRoom + estimateRoom}
          {y}
          dy="0.32em"
          text-anchor="end"
        >
          {writeValue(pooled.estimate)}
        </text>
        {#if hasRange}
          <text
            class:bx--viz-axis__label={true}
            class:bx--viz-axis__label--strong={true}
            x={layoutWidth - GAP}
            {y}
            dy="0.32em"
            text-anchor="end"
          >
            {writeRange(pooled, writeValue, text.to)}
          </text>
        {/if}
      {/if}
    </g>
  {/if}
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
