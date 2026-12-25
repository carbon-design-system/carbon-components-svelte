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

  /**
   * Set to `true` inside a field, such as in the `tags` slot of `Search`.
   * The tags are gray and show only the value, and "Clear all" is left out.
   * Screen readers still read the name of the filter.
   */
  export let inline = false;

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
  import Tag from "../Tag/Tag.svelte";
  import { captureFocusTarget } from "../utils/focus-handoff.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { facetFilterText, facetFormat } from "./facet-filter-text.js";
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
   * @returns {Array<{ id: string; filter: DataTableFilter; value: string; text: string; values?: DataTableFilter["values"] }>}
   */
  function describeFilters(filters, facets, translate) {
    return filters.flatMap((filter, index) => {
      if (!isFilterActive(filter)) return [];
      const facet = facets.find(({ key }) => key === filter.key);
      // Not the place in the list: a tag keeps its button, and with it the
      // focus, when one before it goes.
      const nth = filters
        .slice(0, index)
        .filter(({ key }) => key === filter.key).length;
      const name = facet?.label ?? filter.key;
      /** @param {string} value */
      const textOf = (value) => translate("columnFilter", { name, value });
      const value = facetFilterText(filter, facet, translate, MAX_TAGS);
      const whole = () => [
        {
          id: `${filter.key}-${nth}`,
          filter,
          value,
          text: textOf(value),
        },
      ];
      if (filter.op !== "eq" || filter.negated || facetFormat(facet)) {
        return whole();
      }
      const options = facet && "options" in facet ? facet.options : undefined;
      const chosen = chosenOptions(options ?? [], filter.values).map(
        (option) => ({
          ...option,
          label: option.label || translate("filterBlank", {}),
        }),
      );
      if (chosen.length > MAX_TAGS) return whole();
      return chosen.map(({ label, values }) => ({
        id: `${filter.key}-${nth}-${values[0]}`,
        filter,
        // The values that go with this tag. Unset, all of them do.
        values,
        value: label,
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
        // A group without tags has no place in a field.
        fallback: () =>
          (inline && ref?.closest(".bx--search")?.querySelector("input")) ||
          ref,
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
  class:bx--applied-filters--inline={inline}
  class:bx--applied-filters--empty={tags.length === 0}
>
  {#each tags as tag, index (tag.id)}
    <Tag
      filter
      type={inline ? "gray" : "high-contrast"}
      maxWidth="100%"
      title={translateWithId("removeFilter", {})}
      on:close={() => remove(tag, index)}
      >{#if inline}<span class:bx--visually-hidden={true}>{tag.text}</span><span
          aria-hidden="true">{tag.value}</span
        >{:else}{tag.text}{/if}</Tag
    >
  {:else}
    <span class:bx--visually-hidden={true}
      >{translateWithId("noFilters", {})}</span
    >
  {/each}
  {#if tags.length > 1 && !hideClearAll && !inline}
    <Button
      kind="ghost"
      size="small"
      bind:ref={clearRef}
      on:click={() => change([], clearRef)}
      >{translateWithId("clearAllFilters", {})}</Button
    >
  {/if}
</div>
