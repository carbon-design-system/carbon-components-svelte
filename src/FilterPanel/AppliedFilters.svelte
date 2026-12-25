<script>
  /**
   * @event {ReadonlyArray<DataTableFilter>} change - The filters after a press on a tag or on "Clear all"
   * @restProps {div}
   */

  /** @typedef {import("../DataTable/column-filters.js").DataTableFilter} DataTableFilter */

  /**
   * @typedef {"activeFilters" | "removeFilter" | "clearAllFilters" | "columnFilter" | "filterContains" | "filterFrom" | "filterUpTo" | "filterRange" | "filterMore" | "filterNot" | "filterBlank" | "noFilters"} AppliedFiltersTranslationId
   */

  /**
   * @typedef {object} AppliedFiltersTranslationParams
   * @property {string} [name] - Name of the facet
   * @property {string} [value] - The filter's values, as text
   * @property {string} [from]
   * @property {string} [to]
   * @property {number} [count] - Number of values left out of the text
   */

  /**
   * Specify the facets, as for `FilterPanel`. They name the filters.
   * @type {ReadonlyArray<import("./filter-model.js").Facet>}
   */
  export let facets = [];

  /**
   * Specify the filters.
   * @type {ReadonlyArray<DataTableFilter>}
   * @bindable writable
   */
  export let filters = [];

  /** Set to `true` to leave out the button that removes every filter. It shows from two tags on */
  export let hideClearAll = false;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    activeFilters: "activeFilters",
    removeFilter: "removeFilter",
    clearAllFilters: "clearAllFilters",
    columnFilter: "columnFilter",
    filterContains: "filterContains",
    filterFrom: "filterFrom",
    filterUpTo: "filterUpTo",
    filterRange: "filterRange",
    filterMore: "filterMore",
    filterNot: "filterNot",
    filterBlank: "filterBlank",
    noFilters: "noFilters",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: AppliedFiltersTranslationId, params: AppliedFiltersTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) =>
        String(
          params[/** @type {keyof AppliedFiltersTranslationParams} */ (key)] ??
            "",
        ),
      )
    );
  };

  /**
   * Obtain a reference to the outer element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import { isFilterActive } from "../DataTable/column-filters.js";
  import { filterText } from "../DataTable/filter-text.js";
  import Tag from "../Tag/Tag.svelte";
  import { captureFocusTarget } from "../utils/focus-handoff.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { chosenOptions } from "./filter-model.js";

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();

  /** @type {Record<AppliedFiltersTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.activeFilters]: "Active filters",
    [translationIds.removeFilter]: "Remove filter",
    [translationIds.clearAllFilters]: "Clear all",
    [translationIds.columnFilter]: "{name}: {value}",
    [translationIds.filterContains]: "contains “{value}”",
    [translationIds.filterFrom]: "from {from}",
    [translationIds.filterUpTo]: "up to {to}",
    [translationIds.filterRange]: "{from} to {to}",
    [translationIds.filterMore]: "{value} and {count} more",
    [translationIds.filterNot]: "not {value}",
    [translationIds.filterBlank]: "blank",
    [translationIds.noFilters]: "No active filters",
  };

  /** With more choices than this, a filter is one tag. */
  const MAX_TAGS = 3;

  $: tags = describeFilters(filters, facets, translateWithId);

  /**
   * @param {ReadonlyArray<DataTableFilter>} filters
   * @param {ReadonlyArray<import("./filter-model.js").Facet>} facets
   * @param {typeof translateWithId} translate
   * @returns {Array<{ id: string; filter: DataTableFilter; text: string; values?: DataTableFilter["values"] }>}
   */
  function describeFilters(filters, facets, translate) {
    return filters.flatMap((filter, index) => {
      if (!isFilterActive(filter)) return [];
      const facet = facets.find(({ key }) => key === filter.key);
      const name = facet?.label ?? filter.key;
      /** @param {string} value */
      const textOf = (value) => translate("columnFilter", { name, value });
      const format =
        facet && "format" in facet
          ? /** @type {((value: unknown) => string) | undefined} */ (
              facet.format
            )
          : undefined;

      if (filter.op !== "eq" || format) {
        const show = filter.op === "contains" ? String : (format ?? String);
        const value = filterText(filter, show, translate, MAX_TAGS);
        return [{ id: `${filter.key}-${index}`, filter, text: textOf(value) }];
      }

      const options = facet && "options" in facet ? facet.options : undefined;
      const chosen = chosenOptions(options ?? [], filter.values).map(
        (option) => ({
          ...option,
          label: option.label || translate("filterBlank", {}),
        }),
      );
      if (filter.negated || chosen.length > MAX_TAGS) {
        const labels = { ...filter, values: chosen.map(({ label }) => label) };
        const value = filterText(labels, String, translate, MAX_TAGS);
        return [{ id: `${filter.key}-${index}`, filter, text: textOf(value) }];
      }
      return chosen.map(({ label, values }) => ({
        id: `${filter.key}-${index}-${values[0]}`,
        filter,
        // The values that go with this tag. Unset, all of them do.
        values,
        text: textOf(label),
      }));
    });
  }

  /**
   * @param {(typeof tags)[number]} tag
   * @param {number} index
   */
  function remove({ filter, values }, index) {
    const others = values
      ? filter.values.filter((value) => !values.includes(value))
      : [];
    change(
      filters.flatMap((item) => {
        if (item !== filter) return [item];
        return others.length > 0 ? [{ ...item, values: others }] : [];
      }),
      ref?.querySelectorAll(".bx--tag--filter")[index],
    );
  }

  /**
   * Focus moves from a button that this removes to the next tag, or after the
   * last one to the group.
   * @param {ReadonlyArray<DataTableFilter>} next
   * @param {Element | null | undefined} removed
   */
  function change(next, removed) {
    const restore = captureFocusTarget(
      /** @type {HTMLElement | null | undefined} */ (removed),
      {
        siblings: () => ref?.querySelectorAll(".bx--tag--filter") ?? [],
        fallback: () => ref,
      },
    );
    filters = next;
    dispatch("change", next);
    restore();
  }

  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let clearRef = null;
</script>

<div
  bind:this={ref}
  role="group"
  aria-label={translateWithId("activeFilters", {})}
  tabindex="-1"
  {...$$restProps}
  class:bx--applied-filters={true}
  class:bx--applied-filters--empty={tags.length === 0}
>
  {#each tags as tag, index (tag.id)}
    <Tag
      filter
      type="high-contrast"
      maxWidth="100%"
      title={translateWithId("removeFilter", {})}
      on:close={() => remove(tag, index)}>{tag.text}</Tag
    >
  {:else}
    <span class:bx--visually-hidden={true}
      >{translateWithId("noFilters", {})}</span
    >
  {/each}
  {#if tags.length > 1 && !hideClearAll}
    <Button
      kind="ghost"
      size="small"
      bind:ref={clearRef}
      on:click={() => change([], clearRef)}
      >{translateWithId("clearAllFilters", {})}</Button
    >
  {/if}
</div>
