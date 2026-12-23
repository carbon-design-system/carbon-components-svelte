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
   */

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
          ? value.toLocaleString("en-US")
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
  import { closeRange, isFilterActive } from "./column-filters.js";
  import { headerText } from "./data-table-utils.js";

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

  /** From this many values on, a tag names only the first. */
  const SHORTEN_FROM = 3;

  const table = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Readable<{ filters: ReadonlyArray<DataTableFilter>; headers: ReadonlyArray<import("./DataTable.svelte").DataTableHeader<any>>; rows: ReadonlyArray<unknown>; shown: number }>} */
  const tableFilters =
    table?.tableFilters ??
    readable({ filters: [], headers: [], rows: [], shown: 0 });
  const tableSize = table?.tableSize ?? readable(undefined);

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let clearRef = null;

  $: small = $tableSize === "compact" || $tableSize === "short";
  $: ({ filters, headers, shown } = $tableFilters);
  $: total = $tableFilters.rows.length;
  $: tags = describeFilters(filters, headers, filterText, translateWithId);
  $: countText = translateWithId(shown === total ? "allRows" : "filteredRows", {
    shown,
    total,
  });

  /**
   * @param {ReadonlyArray<DataTableFilter>} filters
   * @param {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<any>>} headers
   * @param {((filter: DataTableFilter) => string | undefined) | undefined} textOf
   * @param {Translate} translate
   */
  function describeFilters(filters, headers, textOf, translate) {
    /** @type {Map<string, number>} */
    const seen = new Map();
    return filters.filter(isFilterActive).map((filter) => {
      const { key } = filter;
      const nth = seen.get(key) ?? 0;
      seen.set(key, nth + 1);
      const header = headers.find((header) => header.key === key);
      const value =
        textOf?.(filter) ??
        describeValues(closeRange(filter), header, translate);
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
   * @param {Translate} translate
   */
  function describeValues({ op, values, negated }, header, translate) {
    const display = /** @type {((value: unknown) => unknown) | undefined} */ (
      header?.display
    );
    /** @param {string | number | boolean} value */
    const show = (value) =>
      value === ""
        ? translate("filterBlank", {})
        : String(display && op !== "contains" ? display(value) : value);
    const [from, to = ""] = values.slice(0, 2).map(show);
    const list =
      values.length < SHORTEN_FROM
        ? values.map(show).join(", ")
        : translate("filterMore", {
            value: from,
            count: values.length - 1,
          });
    const text = {
      eq: () => list,
      contains: () => translate("filterContains", { value: list }),
      gte: () => translate("filterFrom", { from }),
      lte: () => translate("filterUpTo", { to: from }),
      between: () => translate("filterRange", { from, to }),
    }[op]();
    return negated ? translate("filterNot", { value: text }) : text;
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
  let prevCountText;

  /**
   * The first count is part of the page. The table announces that there are
   * no rows itself.
   * @param {string} text
   */
  function announceCount(text) {
    if (text === prevCountText) return;
    prevCountText = text;
    if (mounted && shown > 0) announceStatus(text);
  }

  $: announceCount(countText);

  onMount(() => {
    mounted = true;
  });
</script>

{#if tags.length > 0}
  <div
    bind:this={ref}
    role="group"
    aria-label={translateWithId("activeFilters", {})}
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
    <Button
      kind="ghost"
      size={small ? "xs" : "small"}
      bind:ref={clearRef}
      on:click={() => change([], clearRef)}
      >{translateWithId("clearFilters", {})}</Button
    >
    <span class:bx--table-filters__count={true}><bdi>{countText}</bdi></span>
  </div>
{/if}
<span role="status" class:bx--visually-hidden={true}>{statusText}</span>
