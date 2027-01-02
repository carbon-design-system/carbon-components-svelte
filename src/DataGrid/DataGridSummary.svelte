<script>
  /**
   * @typedef {import("./DataGrid.svelte").DataGridRow} DataGridRow
   * @typedef {import("./DataGrid.svelte").DataGridColumn} DataGridColumn
   * @typedef {import("./DataGrid.svelte").DataGridRange} DataGridRange
   * @typedef {"average" | "count" | "sum"} DataGridFigure
   * @restProps {div}
   */

  /**
   * Specify the grid's rows.
   * @type {ReadonlyArray<DataGridRow | undefined>}
   */
  export let rows = [];

  /**
   * Specify the grid's changes that aren't saved, to count them in the
   * figures.
   * @type {Record<string, Record<string, any>> | undefined}
   */
  export let changes = undefined;

  /**
   * Specify the number of rows in the whole set, when `rows` holds only some
   * of them.
   * @type {number | undefined}
   */
  export let totalRows = undefined;

  /**
   * Set to `true` while rows are loading. After a second, the bar says so in
   * place of what is selected.
   */
  export let loading = false;

  /** Specify the text that shows while rows are loading */
  export let loadingText = "Loading rows";

  /**
   * Specify the grid's columns.
   * @type {ReadonlyArray<DataGridColumn>}
   */
  export let columns = [];

  /**
   * Specify the grid's selection. Bind `selection` on `DataGrid` to the same
   * variable.
   * @type {DataGridRange | null}
   */
  export let selection = null;

  /**
   * Specify the figures to show, in order. A figure that would mean nothing
   * for the selection is left out.
   * @type {ReadonlyArray<DataGridFigure>}
   */
  export let figures = ["average", "count", "sum"];

  /** Specify the name of the summary for assistive technology */
  export let labelText = "Selection summary";

  /** Specify the name of the average */
  export let averageText = "Average";

  /** Specify the name of the count, which counts the numbers */
  export let countText = "Count";

  /** Specify the name of the sum */
  export let sumText = "Sum";

  /**
   * Override the text that says how many rows there are, when nothing is
   * selected. `locale` is the one of `setLocaleContext`.
   * @type {(rows: number, locale?: string) => string}
   */
  export let rowsText = defaultRowsText;

  /**
   * Override the text that says what is selected.
   * `locale` is the one of `setLocaleContext`.
   * @type {(rows: number, columns: number, locale?: string) => string}
   */
  export let selectedText = defaultSelectedText;

  /**
   * Override the text that says some selected rows aren't in `rows` yet. It
   * shows in place of the figures, which would be wrong without them.
   * `locale` is the one of `setLocaleContext`.
   * @type {(rows: number, locale?: string) => string}
   */
  export let missingText = defaultMissingText;

  import { onMount } from "svelte";
  import InlineLoading from "../InlineLoading/InlineLoading.svelte";
  import { LOADING_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { summarizeDataGrid } from "./summarize.js";

  const localeContext = getLocaleContext();

  /**
   * @param {number} rows
   * @param {string} [locale]
   */
  function defaultRowsText(rows, locale) {
    return `${rows.toLocaleString(locale)} ${rows === 1 ? "row" : "rows"}`;
  }

  /**
   * @param {number} rows
   * @param {number} columns
   * @param {string} [locale]
   */
  function defaultSelectedText(rows, columns, locale) {
    return `${defaultRowsText(rows, locale)} by ${columns.toLocaleString(locale)} ${columns === 1 ? "column" : "columns"}`;
  }

  /**
   * @param {number} rows
   * @param {string} [locale]
   */
  function defaultMissingText(rows, locale) {
    return `${rows.toLocaleString(locale)} of the selected rows ${rows === 1 ? "hasn't" : "haven't"} loaded`;
  }

  let mounted = false;
  let slow = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  $: if (mounted) wait(loading);

  /** @param {boolean} loading */
  function wait(loading) {
    clearTimeout(timer);
    slow = false;
    if (loading)
      timer = setTimeout(() => (slow = true), LOADING_ANNOUNCE_DELAY_MS);
  }

  onMount(() => {
    mounted = true;
    return () => clearTimeout(timer);
  });

  $: names = { average: averageText, count: countText, sum: sumText };
  $: summary = summarizeDataGrid(rows, columns, selection, changes);
  // One number is already in its cell.
  $: shown =
    summary && summary.count > 1 && summary.missing === 0
      ? figures.filter((figure) => summary?.[figure] !== undefined)
      : [];

  /**
   * @param {DataGridFigure} figure
   * @param {number} value
   * @param {DataGridColumn["format"]} format
   * @param {string | undefined} locale
   */
  function figureText(figure, value, format, locale) {
    return figure === "count" || !format
      ? value.toLocaleString(locale)
      : format(value, {});
  }
</script>

<div
  role="group"
  aria-label={labelText}
  {...$$restProps}
  class="bx--data-grid-summary {$$restProps.class ?? ''}"
>
  <span class="bx--data-grid-summary__range">
    {#if slow}
      <InlineLoading size="sm" decorative description={loadingText} />
    {:else if !summary}
      {rowsText(totalRows ?? rows.length, $localeContext.locale)}
    {:else if summary.missing > 0}
      {missingText(summary.missing, $localeContext.locale)}
    {:else}
      {selectedText(summary.rows, summary.columns, $localeContext.locale)}
    {/if}
  </span>
  {#if shown.length > 0}
    <dl class="bx--data-grid-summary__figures">
      {#each shown as figure (figure)}
        <div class="bx--data-grid-summary__figure">
          <dt>{names[figure]}</dt>
          <dd class="bx--data-grid-summary__value">
            {figureText(
              figure,
              summary?.[figure] ?? 0,
              summary?.format,
              $localeContext.locale,
            )}
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
</div>
