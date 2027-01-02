<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("./marimekko-geometry.js").MarimekkoItem<T> | null} hover Fires when the pointer or a key moves to another block, and with `null` when it leaves.
   * @event {import("./marimekko-geometry.js").MarimekkoItem<T> & { originalEvent: Event }} select Fires when a block is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the rows, one per column and series. Rows with the same two are
   * summed, and a value below zero counts as zero.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the column of a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let x;

  /**
   * Specify how to read the value of a row. It sets the height of a block, as
   * its part of the column.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify how to read the series of a row. A series has one color in all
   * columns.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let series;

  /**
   * Specify how to read the size of a column, which sets its width. The first
   * row of a column that has one counts. Defaults to the sum of its values.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let xValue = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the unit */
  export let subtitle = "";

  /**
   * Specify the order of the columns: that of the data, or the widest first.
   * @type {"none" | "value"}
   */
  export let sort = "none";

  /** Specify the height of the columns in pixels, without their names */
  export let height = 280;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Without it, the tooltip has the share alone.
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

  /** Set to `false` to hide the legend, which shows and hides the series */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Series";

  /**
   * Specify the hidden series. The last one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /** Set to `true` to make blocks selectable */
  export let selectable = false;

  /**
   * Specify the selected block, as `"column/series"`.
   * @type {string | null}
   */
  export let selected = null;

  /** Set to `true` to move the blocks to their new place when the data changes */
  export let transition = false;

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
   * Override the header of the series in the table and in the CSV file.
   * @type {{ series?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/describe-parts.js").ColumnWords>}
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
  import ChartBlocks from "../Chart/ChartBlocks.svelte";
  import { toAccessor } from "../utils/accessor.js";
  import { COLUMN_WORDS } from "../utils/describe-parts.js";
  import {
    formatPartialShare,
    resolveFormat,
  } from "../utils/format-compact.js";
  import {
    colorGroups,
    dropGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { onColor } from "../utils/tokens.js";
  import { buildMarimekko } from "./marimekko-geometry.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();

  /** The room for the name of a column and its share. */
  const HEAD = 40;

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: width = measured || 640;
  $: tall = room ? Math.max(0, room - HEAD) : height;
  $: seriesOf = toAccessor(series);
  $: keys = listGroups(data, seriesOf);
  $: groupColors = colorGroups(keys, palette, { ...$pageColors, ...colors });
  $: hiddenKeys = new Set(hidden.map(String));
  // Depends on the data, the options and the size only, so hover never lays
  // the blocks out again.
  $: chart = buildMarimekko(dropGroups(data, seriesOf, hiddenKeys), {
    x: toAccessor(x),
    y: toAccessor(y),
    series: seriesOf,
    xValue: xValue === undefined ? undefined : toAccessor(xValue),
    keys,
    sort,
    width,
    height: tall,
  });
  $: write = resolveFormat(format, effectiveLocale);
  $: writeShare = (/** @type {number} */ share) =>
    formatPartialShare(share, { locale: effectiveLocale, digits: 0 });
  $: cells = chart.columns.flatMap((column) => column.cells);
  $: heads = chart.columns.map((column) => ({
    key: column.key,
    name: column.key,
    value: writeShare(column.share),
    x: column.x,
    width: column.width,
  }));
  $: blocks = chart.columns.flatMap((column) =>
    column.cells.map((cell) => {
      const color = groupColors.get(cell.series);
      const share = writeShare(cell.share);
      return {
        id: cell.id,
        name: cell.series,
        label: share,
        text: "",
        ...(format === undefined
          ? { value: share }
          : { value: write(cell.value), share }),
        path: [column.key],
        x: column.x,
        y: HEAD + cell.y0,
        width: column.width,
        height: cell.height,
        color,
        on: onColor(color),
      };
    }),
  );
  $: words = { ...COLUMN_WORDS, ...(typeof summary === "object" && summary) };
  $: size = words.size(chart.columns.length, keys.length - hiddenKeys.size);
  $: largest = chart.columns.reduce(
    (most, column) => (most && most.size >= column.size ? most : column),
    chart.columns[0],
  );
  $: columns = [
    headerLabels.series ?? "Series",
    ...chart.columns.map(
      (column) => `${column.key} (${writeShare(column.share)})`,
    ),
  ];
  // The share of each series in each column.
  $: shares = keys
    .filter((key) => !hiddenKeys.has(key))
    .map((key) => ({
      key,
      values: chart.columns.map(
        (column) =>
          column.cells.find((cell) => cell.series === key)?.share ?? null,
      ),
    }));

  /** @param {number} index */
  function detail(index) {
    const { y0: _y0, height: _height, ...item } = cells[index];
    return item;
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    const item = detail(index);
    selected = selected === item.id ? null : item.id;
    dispatch("select", { ...item, originalEvent });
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

<ChartBlocks
  bind:ref
  bind:view
  {blocks}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={blocks.length === 0}
  {width}
  height={HEAD + tall}
  {heads}
  stacked
  {selectable}
  {selected}
  selectedLabel={words.selected}
  {transition}
  {size}
  summary={summary && largest
    ? `${size} ${words.largest(largest.key, writeShare(largest.share))}`
    : ""}
  groups={legend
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
    rows: shares.map(({ key, values }) => ({
      key,
      name: key,
      cells: values.map((share) => (share === null ? "–" : writeShare(share))),
    })),
  })}
  read={() => ({
    columns: [columns[0], ...chart.columns.map((column) => column.key)],
    rows: shares.map(({ key, values }) => [key, ...values]),
  })}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : detail(index))}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
  on:toggle={({ detail: { key, isolate } }) => toggle(String(key), isolate)}
>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartBlocks>
