<script>
  /** @restProps {div} */

  /** @typedef {import("./column-filters.js").DataTableFilter} DataTableFilter */

  /**
   * @typedef {"activeFilters" | "removeFilter" | "clearFilters" | "columnFilter" | "filterContains" | "filterFrom" | "filterUpTo" | "filterRange" | "filterMore" | "filterNot" | "filterBlank" | "filteredRows" | "allRows"} TableFiltersTranslationId
   */

  /**
   * @typedef {object} TableFiltersTranslationParams
   * @property {string} [name] - Name of the column
   * @property {string} [value] - The filter's values, as text
   * @property {string} [from]
   * @property {string} [to]
   * @property {number} [count] - Number of values left out of the text
   * @property {number} [shown] - Number of rows that match
   * @property {number} [total] - Number of rows in the table
   * @property {string} [locale] - The locale to write the numbers in
   */

  /** Set to `true` to show the number of rows without a filter too, so that the first filter doesn't move the table */
  export let persistent = false;

  /**
   * Override what a tag says of its filter, after the name of the column.
   * Unset, or for a filter it returns `undefined` for, the header's `display`
   * formats the values, called without a row.
   * @type {((filter: DataTableFilter) => string | undefined) | undefined}
   */
  export let filterText = undefined;

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: TableFiltersTranslationId, params: TableFiltersTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value =
          params[/** @type {keyof TableFiltersTranslationParams} */ (key)];
        return typeof value === "number"
          ? value.toLocaleString(params.locale ?? "en-US")
          : (value ?? "");
      })
    );
  };

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    activeFilters: "activeFilters",
    removeFilter: "removeFilter",
    clearFilters: "clearFilters",
    columnFilter: "columnFilter",
    filterContains: "filterContains",
    filterFrom: "filterFrom",
    filterUpTo: "filterUpTo",
    filterRange: "filterRange",
    filterMore: "filterMore",
    filterNot: "filterNot",
    filterBlank: "filterBlank",
    filteredRows: "filteredRows",
    allRows: "allRows",
  });

  import { getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import { createStatusAnnouncer } from "../ListBox/menu-status.js";
  import Tag from "../Tag/Tag.svelte";
  import { captureFocusTarget } from "../utils/focus-handoff.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import { withLocale } from "../utils/with-locale.js";
  import { isFilterActive } from "./column-filters.js";
  import { headerText } from "./data-table-utils.js";
  import { filterText as formatFilter } from "./filter-text.js";
  import { displayColumnValue } from "./number-column.js";

  const translate = getTranslateContext();

  /** @type {Record<TableFiltersTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.activeFilters]: "Active filters",
    [translationIds.removeFilter]: "Remove filter",
    [translationIds.clearFilters]: "Clear filters",
    [translationIds.columnFilter]: "{name}: {value}",
    [translationIds.filterContains]: "contains “{value}”",
    [translationIds.filterFrom]: "from {from}",
    [translationIds.filterUpTo]: "up to {to}",
    [translationIds.filterRange]: "{from} to {to}",
    [translationIds.filterMore]: "{value} and {count} more",
    [translationIds.filterNot]: "not {value}",
    [translationIds.filterBlank]: "blank",
    [translationIds.filteredRows]: "{shown} of {total} rows",
    [translationIds.allRows]: "{total} rows",
  };

  /** @typedef {(id: TableFiltersTranslationId, params: TableFiltersTranslationParams) => string} Translate */

  /** With more values than this, a tag names only the first. */
  const MAX_NAMED_VALUES = 2;

  const table = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Readable<{ filters: ReadonlyArray<DataTableFilter>; headers: ReadonlyArray<import("./DataTable.svelte").DataTableHeader<any>>; rows: ReadonlyArray<unknown>; shown: number; locale?: string }>} */
  const tableFilters =
    table?.tableFilters ??
    readable({ filters: [], headers: [], rows: [], shown: 0 });
  const tableSize = table?.tableSize ?? readable(undefined);

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let clearRef = null;

  $: small = $tableSize === "compact" || $tableSize === "short";
  $: ({ filters, headers, shown, locale } = $tableFilters);
  $: total = $tableFilters.rows.length;
  $: tags = describeFilters(
    filters,
    headers,
    locale,
    filterText,
    withLocale(translateWithId, locale),
  );
  $: countText = translateWithId(shown === total ? "allRows" : "filteredRows", {
    shown,
    total,
    locale,
  });

  /**
   * @param {ReadonlyArray<DataTableFilter>} filters
   * @param {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<any>>} headers
   * @param {string | undefined} locale
   * @param {((filter: DataTableFilter) => string | undefined) | undefined} textOf
   * @param {Translate} translate
   */
  function describeFilters(filters, headers, locale, textOf, translate) {
    /** @type {Map<string, number>} */
    const seen = new Map();
    return filters.filter(isFilterActive).map((filter) => {
      const { key } = filter;
      const nth = seen.get(key) ?? 0;
      seen.set(key, nth + 1);
      const header = headers.find((header) => header.key === key);
      const value =
        textOf?.(filter) ?? describeValues(filter, header, locale, translate);
      const name = (header && headerText(header)) || key;
      return {
        // A list can hold two filters for one column.
        id: `${key}-${nth}`,
        filter,
        text: translate("columnFilter", { name, value }),
      };
    });
  }

  /**
   * @param {DataTableFilter} filter
   * @param {import("./DataTable.svelte").DataTableHeader<any> | undefined} header
   * @param {string | undefined} locale
   * @param {Translate} translate
   */
  function describeValues(filter, header, locale, translate) {
    return formatFilter(
      filter,
      (value) => {
        if (value === "") return translate("filterBlank", {});
        return String(
          filter.op === "contains"
            ? value
            : displayColumnValue(header, value, locale),
        );
      },
      translate,
      MAX_NAMED_VALUES,
    );
  }

  /**
   * Apply `next`, and move focus from a button that this removes: to the next
   * tag, or after the last one to the table's search field.
   * @param {ReadonlyArray<DataTableFilter>} next
   * @param {Element | null | undefined} removed
   */
  function change(next, removed) {
    const container = ref?.closest(".bx--data-table-container");
    const restore = captureFocusTarget(
      /** @type {HTMLElement | null | undefined} */ (removed),
      {
        siblings: () => ref?.querySelectorAll(".bx--tag--filter") ?? [],
        fallback: () =>
          container?.querySelector(".bx--table-toolbar .bx--search-input") ??
          container?.querySelector(selectorTabbable),
      },
    );
    table?.setFilters(next);
    restore();
  }

  let statusText = "";
  const announceStatus = createStatusAnnouncer((text) => (statusText = text));
  let mounted = false;
  /** @type {undefined | string} */
  let prevCounts;

  /**
   * The first count is part of the page. The table announces that there are
   * no rows itself.
   * @param {string} text
   * @param {string} counts
   */
  function announceCount(text, counts) {
    if (counts === prevCounts) return;
    prevCounts = counts;
    if (mounted && shown > 0) announceStatus(text);
  }

  $: announceCount(countText, `${shown}/${total}`);

  onMount(() => {
    mounted = true;
  });
</script>

{#if tags.length > 0 || persistent}
  <div
    bind:this={ref}
    role={tags.length > 0 ? "group" : undefined}
    aria-label={tags.length > 0
      ? translateWithId("activeFilters", {})
      : undefined}
    {...$$restProps}
    class:bx--table-filters={true}
    class:bx--table-filters--sm={small}
  >
    {#each tags as { id, filter, text }, index (id)}
      <Tag
        filter
        type="high-contrast"
        maxWidth="100%"
        title={translateWithId("removeFilter", {})}
        on:close={() =>
          change(
            filters.filter((item) => item !== filter),
            ref?.querySelectorAll(".bx--tag--filter")[index],
          )}>{text}</Tag
      >
    {/each}
    {#if tags.length > 0}
      <Button
        kind="ghost"
        size={small ? "xs" : "small"}
        bind:ref={clearRef}
        on:click={() => change([], clearRef)}
        >{translateWithId("clearFilters", {})}</Button
      >
    {/if}
    <span class:bx--table-filters__count={true}><bdi>{countText}</bdi></span>
  </div>
{/if}
<span role="status" class:bx--visually-hidden={true}>{statusText}</span>
