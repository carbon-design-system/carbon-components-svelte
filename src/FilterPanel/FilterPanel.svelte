<script>
  /**
   * @event {ReadonlyArray<DataTableFilter>} change - The filters after a choice, or after Apply when `mode` is `"batch"`
   * @restProps {div}
   */

  /**
   * @typedef {import("../DataTable/column-filters.js").DataTableFilter} DataTableFilter
   */

  /**
   * @typedef {"clear" | "clearFacet" | "findOption" | "noOptions" | "showAll" | "showFewer" | "anyValue" | "blankValue" | "rangeFrom" | "rangeTo" | "mostResults" | "oneResult" | "results" | "noResults" | "showResults" | "showList" | "resetFilters" | "applyFilters"} FilterPanelTranslationId
   */

  /**
   * @typedef {object} FilterPanelTranslationParams
   * @property {string} [name] - Name of the facet
   * @property {string} [search] - Text to find an option by
   * @property {number} [count]
   * @property {string} [locale] - The locale to write `count` in
   * @property {string} [from]
   * @property {string} [to]
   * @property {string} [results] - Number of results, as text
   */

  /**
   * Specify the groups of filters.
   * @type {ReadonlyArray<import("./filter-model.js").Facet>}
   */
  export let facets = [];

  /**
   * Specify the filters. They have the format of `DataTable`'s `filters`.
   * @type {ReadonlyArray<DataTableFilter>}
   * @bindable writable
   */
  export let filters = [];

  /**
   * The filters as the controls show them. With `mode="batch"`, they are ahead
   * of `filters` until Apply.
   * @type {ReadonlyArray<DataTableFilter>}
   * @bindable readonly
   */
  export let draft = filters;

  /**
   * Specify the number of results of each option, by facet and value, as from
   * `facetCounts`. Unset, the options have no numbers.
   * @type {import("./filter-model.js").FacetCounts | undefined}
   */
  export let counts = undefined;

  /**
   * Specify the number of results. Screen readers hear it after a choice, and
   * the button that closes a `FilterFlyout` shows it.
   * @type {number | undefined}
   */
  export let resultCount = undefined;

  /**
   * Specify when a choice filters the list: at once, or after Apply. Use
   * `"batch"` when an answer takes more than a second.
   * @type {"instant" | "batch"}
   */
  export let mode = "instant";

  /**
   * Override the text of a number of results, such as "18 services".
   * @type {((count: number) => string) | undefined}
   */
  export let resultsText = undefined;

  /**
   * Specify a BCP 47 locale for numbers and the calendar.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    clear: "clear",
    clearFacet: "clearFacet",
    findOption: "findOption",
    noOptions: "noOptions",
    showAll: "showAll",
    showFewer: "showFewer",
    anyValue: "anyValue",
    blankValue: "blankValue",
    rangeFrom: "rangeFrom",
    rangeTo: "rangeTo",
    mostResults: "mostResults",
    oneResult: "oneResult",
    results: "results",
    noResults: "noResults",
    showResults: "showResults",
    showList: "showList",
    resetFilters: "resetFilters",
    applyFilters: "applyFilters",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: FilterPanelTranslationId, params: FilterPanelTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value =
          params[/** @type {keyof FilterPanelTranslationParams} */ (key)];
        return typeof value === "number"
          ? value.toLocaleString(params.locale ?? "en-US")
          : (value ?? "");
      })
    );
  };

  /** Set an id for the panel. */
  export let id = useId("filter-panel");

  /**
   * Obtain a reference to the outer element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import { createStatusAnnouncer } from "../ListBox/menu-status.js";
  import { debounce } from "../utils/debounce.js";
  import { deepEqual } from "../utils/deep-equal.js";
  import { useId } from "../utils/id-scope.js";
  import { idToken } from "../utils/id-token.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import FilterFacet from "./FilterFacet.svelte";
  import { replaceFilters, splitFilters } from "./filter-model.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();

  /** @type {Record<FilterPanelTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.clear]: "Clear",
    [translationIds.clearFacet]: "Clear {name}",
    [translationIds.findOption]: "Find in {name}",
    [translationIds.noOptions]: "Nothing matches “{search}”.",
    [translationIds.showAll]: "Show all {count}",
    [translationIds.showFewer]: "Show fewer",
    [translationIds.anyValue]: "Any",
    [translationIds.blankValue]: "Blank",
    [translationIds.rangeFrom]: "From",
    [translationIds.rangeTo]: "To",
    [translationIds.mostResults]: "Most results are from {from} to {to}",
    [translationIds.oneResult]: "1 result",
    [translationIds.results]: "{count} results",
    [translationIds.noResults]: "Nothing matches",
    [translationIds.showResults]: "Show {results}",
    [translationIds.showList]: "Show results",
    [translationIds.resetFilters]: "Reset",
    [translationIds.applyFilters]: "Apply",
  };

  /** Several choices in a row are one announcement. */
  const ANNOUNCE_DELAY = 800;

  /** @type {{ isFlyout: import("svelte/store").Readable<boolean>; close: () => void; pending: { filters?: ReadonlyArray<DataTableFilter>; draft?: ReadonlyArray<DataTableFilter> } } | undefined} */
  const flyout = getContext("carbon:FilterFlyout");
  const isFlyout = flyout?.isFlyout ?? readable(false);

  /** A copy, so filters that a page replaces in place still differ from it. */
  let applied = [...filters];
  draft =
    flyout?.pending.draft && deepEqual(flyout.pending.filters, filters)
      ? flyout.pending.draft
      : filters;

  $: syncFilters(filters);
  $: if (flyout) flyout.pending = { filters: applied, draft };
  $: shown = facets.filter((facet) => {
    if (!facet.showWhen || facet.showWhen(draft)) return true;
    const { editable, locked } = splitFilters(facet, draft);
    return editable.length + locked.length > 0;
  });
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: resultText = describeCount(
    resultCount,
    resultsText,
    translateWithId,
    effectiveLocale,
  );
  $: closeText = resultCount
    ? translateWithId("showResults", {
        count: resultCount,
        results: resultText,
        locale: effectiveLocale,
      })
    : resultText || translateWithId("showList", {});

  /**
   * Filters from outside replace the choices that wait for Apply.
   * @param {ReadonlyArray<DataTableFilter>} next
   */
  function syncFilters(next) {
    if (deepEqual(next, applied)) return;
    applied = [...next];
    draft = next;
  }

  /**
   * @param {number | undefined} count
   * @param {typeof resultsText} textOf
   * @param {typeof translateWithId} translate
   * @param {string | undefined} inLocale
   */
  function describeCount(count, textOf, translate, inLocale) {
    if (count === undefined) return "";
    if (count === 0) return translate("noResults", {});
    return (
      textOf?.(count) ??
      translate(count === 1 ? "oneResult" : "results", {
        count,
        locale: inLocale,
      })
    );
  }

  function apply() {
    if (deepEqual(draft, applied)) return;
    applied = [...draft];
    filters = draft;
    dispatch("change", draft);
  }

  /**
   * @param {string} key
   * @param {ReadonlyArray<DataTableFilter>} next
   */
  function choose(key, next) {
    draft = replaceFilters(draft, key, next);
    if (mode === "instant") apply();
  }

  function showResults() {
    apply();
    flyout?.close();
  }

  let statusText = "";
  let mounted = false;
  /** @type {undefined | string} */
  let prevResultText;
  const announce = debounce(
    createStatusAnnouncer((text) => (statusText = text)),
    ANNOUNCE_DELAY,
  );

  /** @param {string} text */
  function announceCount(text) {
    if (text === prevResultText) return;
    prevResultText = text;
    if (mounted && text) announce(text);
  }

  $: announceCount(resultText);

  onMount(() => {
    mounted = true;
    return announce.cancel;
  });
</script>

<div
  bind:this={ref}
  {id}
  {...$$restProps}
  class:bx--filter-panel={true}
  class:bx--filter-panel--flyout={$isFlyout}
  class:bx--layer-one={$isFlyout}
>
  {#each shown as facet (facet.key)}
    <FilterFacet
      {facet}
      id="{id}-{idToken(facet.key)}"
      filters={draft}
      counts={counts?.[facet.key]}
      {locale}
      translate={translateWithId}
      on:change={({ detail }) => choose(facet.key, detail)}
    />
  {/each}
  {#if $isFlyout}
    <div class:bx--filter-panel__footer={true}>
      <Button on:click={showResults}>{closeText}</Button>
    </div>
  {:else if mode === "batch"}
    <div class:bx--filter-panel__footer={true}>
      <Button kind="secondary" on:click={() => (draft = applied)}
        >{translateWithId("resetFilters", {})}</Button
      >
      <Button on:click={apply}>{translateWithId("applyFilters", {})}</Button>
    </div>
  {/if}
  <span role="status" class:bx--visually-hidden={true}>{statusText}</span>
</div>
