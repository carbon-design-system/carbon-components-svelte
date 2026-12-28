<script>
  /**
   * One group of `FilterPanel`: the name of the facet and its controls.
   * @event {ReadonlyArray<DataTableFilter>} change - The facet's filters after a choice
   */

  /**
   * @typedef {import("../DataTable/column-filters.js").DataTableFilter} DataTableFilter
   * @typedef {import("./filter-model.js").FilterValue} FilterValue
   * @typedef {import("./filter-model.js").FacetOption} FacetOption
   */

  /** @type {import("./filter-model.js").Facet} */
  export let facet;

  /**
   * The filters of the whole panel.
   * @type {ReadonlyArray<DataTableFilter>}
   */
  export let filters = [];

  /** @type {Record<string, number> | undefined} */
  export let counts = undefined;

  /** @type {string | undefined} */
  export let locale = undefined;

  /** @type {(id: import("./filter-model.js").FacetTextId, params: import("./filter-model.js").FacetTextParams) => string} */
  export let translate;

  /** @type {string} */
  export let id;

  import { createEventDispatcher } from "svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import { rangeFilter } from "../DataTable/column-filters.js";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";
  import RadioButton from "../RadioButton/RadioButton.svelte";
  import Search from "../Search/Search.svelte";
  import TreeView from "../TreeView/TreeView.svelte";
  import { captureFocusTarget } from "../utils/focus-handoff.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import AppliedFilters from "./AppliedFilters.svelte";
  import FilterOptionLabel from "./FilterOptionLabel.svelte";
  import {
    optionLabel,
    optionValues,
    rangeOf,
    splitFilters,
  } from "./filter-model.js";

  const dispatch = createEventDispatcher();

  /** A list with more options than this starts with the first few. */
  const MAX_OPTIONS = 10;
  const FIRST_OPTIONS = 6;

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLButtonElement} */
  let clearRef = null;
  let search = "";
  let showsAll = false;
  let calendarOpen = false;

  $: ({ editable, locked } = splitFilters(facet, filters));
  $: chosen = editable.flatMap(({ values }) => values);
  $: checked = new Set(chosen.map(String));
  $: options = withChosen(
    "options" in facet ? (facet.options ?? []) : [],
    chosen,
  );
  $: isLong = facet.type !== "tree" && options.length > MAX_OPTIONS;
  $: query = isLong ? search.trim().toLowerCase() : "";
  $: found = options.filter((option, index) => {
    if (query) return labelOf(option, blankText).toLowerCase().includes(query);
    return (
      !isLong ||
      showsAll ||
      index < FIRST_OPTIONS ||
      checked.has(String(option.value))
    );
  });
  $: [from, to] = rangeOf(editable);
  $: bars =
    facet.type === "number" && facet.edges && counts
      ? readBars(facet.edges, counts, from, to)
      : [];
  $: tallest = bars.reduce(
    (most, bar) => (bar.count > most.count ? bar : most),
    { start: 0, end: 0, count: 0, isChosen: false },
  );
  $: name = facet.label;
  $: clearText = translate("clear", { name });
  $: blankText = translate("blankValue", {});
  $: formatCount = (/** @type {number} */ count) =>
    count.toLocaleString(locale ?? "en-US");
  $: countOf = (/** @type {unknown} */ value) =>
    counts ? formatCount(counts[String(value)] ?? 0) : undefined;
  $: formatNumber = (/** @type {number} */ value) =>
    facet.type === "number" && facet.format
      ? facet.format(value)
      : formatCount(value);

  /**
   * A value of a filter that no option has stays in the list, or people
   * couldn't remove it.
   * @param {ReadonlyArray<FacetOption>} options
   * @param {ReadonlyArray<FilterValue>} chosen
   */
  function withChosen(options, chosen) {
    if (facet.type !== "list" && facet.type !== "radio") return options;
    const known = new Set(options.map(({ value }) => String(value)));
    const missing = chosen.filter((value) => !known.has(String(value)));
    return [...options, ...missing.map((value) => ({ value }))];
  }

  /**
   * @param {ReadonlyArray<number>} edges
   * @param {Record<string, number>} counts
   * @param {FilterValue} from
   * @param {FilterValue} to
   */
  function readBars(edges, counts, from, to) {
    return edges.slice(0, -1).map((start, index) => {
      const isLast = index === edges.length - 2;
      const end = edges[index + 1];
      return {
        start,
        end,
        count: counts[start] ?? 0,
        isChosen:
          (from === "" || Number(from) < end || isLast) &&
          (to === "" || Number(to) >= start),
      };
    });
  }

  /**
   * @param {FacetOption} option
   * @param {string} blank
   */
  function labelOf(option, blank) {
    return optionLabel(option) || blank;
  }

  /** @param {ReadonlyArray<DataTableFilter>} next */
  function change(next) {
    dispatch("change", [...next, ...locked]);
  }

  /** @param {ReadonlyArray<FilterValue>} values */
  function choose(values) {
    const { key } = facet;
    if (values.length === 0) change([]);
    else if (facet.type === "list" && facet.match === "all") {
      change(values.map((value) => ({ key, op: "eq", values: [value] })));
    } else change([{ key, op: "eq", values }]);
  }

  /** @param {FilterValue} value */
  function toggle(value) {
    choose(
      checked.has(String(value))
        ? chosen.filter((item) => String(item) !== String(value))
        : [...chosen, value],
    );
  }

  /**
   * @param {FilterValue | null | undefined} from
   * @param {FilterValue | null | undefined} to
   */
  function chooseRange(from, to) {
    const filter = rangeFilter(
      facet.key,
      /** @type {string | number | null | undefined} */ (from),
      /** @type {string | number | null | undefined} */ (to),
    );
    change(filter ? [filter] : []);
  }

  /**
   * The first of two days is only half of a choice, so the calendar has to
   * close first.
   * @param {CustomEvent<any>} event
   */
  function chooseDays(event) {
    const { from = "", to = "" } = event.detail?.dateStr ?? {};
    if (event.type === "change" && calendarOpen && (from || to)) return;
    chooseRange(from, to);
  }

  /** @param {CustomEvent<{ checkedIds: ReadonlyArray<string | number> }>} event */
  function chooseBranches(event) {
    const ids = new Set(event.detail.checkedIds.map(String));
    choose(
      options.flatMap(optionValues).filter((value) => ids.has(String(value))),
    );
  }

  /**
   * @param {ReadonlyArray<FacetOption>} options
   * @param {string} blank
   * @returns {any[]}
   */
  function toNodes(options, blank) {
    return options.map((option) => ({
      id: option.value,
      text: labelOf(option, blank),
      nodes: option.children?.length
        ? toNodes(option.children, blank)
        : undefined,
    }));
  }

  /**
   * @param {ReadonlyArray<FacetOption>} options
   * @returns {any[]}
   */
  function branchesOf(options) {
    return options.flatMap(({ value, children }) =>
      children?.length ? [value, ...branchesOf(children)] : [],
    );
  }

  // Every branch starts open, so that no choice is out of sight.
  /** @type {any[]} */
  let expandedIds = facet.type === "tree" ? branchesOf(facet.options) : [];

  function clear() {
    const restore = captureFocusTarget(clearRef, {
      siblings: () => [],
      fallback: () => ref?.querySelector(selectorTabbable),
    });
    dispatch("change", []);
    restore();
  }
</script>

<div
  bind:this={ref}
  role={facet.type === "radio" ? "radiogroup" : "group"}
  aria-labelledby="{id}-name"
  class:bx--filter-panel__group={true}
>
  <div class:bx--filter-panel__heading={true}>
    <span id="{id}-name" class:bx--filter-panel__name={true}>{name}</span>
    {#if editable.length > 0 || locked.length > 0}
      <button
        bind:this={clearRef}
        type="button"
        aria-label={translate("clearFacet", { name })}
        class:bx--filter-panel__action={true}
        on:click={clear}>{clearText}</button
      >
    {/if}
  </div>
  {#if locked.length > 0}
    <AppliedFilters
      facets={[facet]}
      filters={locked}
      hideClearAll
      on:change={({ detail }) => dispatch("change", [...editable, ...detail])}
    />
  {/if}
  {#if isLong}
    <Search
      size="sm"
      labelText={translate("findOption", { name })}
      placeholder={translate("findOption", { name })}
      bind:value={search}
    />
  {/if}
  {#if facet.type === "radio"}
    <RadioButton
      name={id}
      value=""
      labelText={translate("anyValue", { name })}
      checked={chosen.length === 0}
      on:change={() => choose([])}
    />
    {#each found as option (option.value)}
      <RadioButton
        name={id}
        value={String(option.value)}
        checked={checked.has(String(option.value))}
        on:change={() => choose([option.value])}
      >
        <FilterOptionLabel
          slot="labelChildren"
          name={labelOf(option, blankText)}
          count={countOf(option.value)}
        />
      </RadioButton>
    {/each}
  {:else if facet.type === "list"}
    {#each found as option (option.value)}
      <Checkbox
        noMargin
        value={option.value}
        checked={checked.has(String(option.value))}
        on:change={() => toggle(option.value)}
      >
        <FilterOptionLabel
          slot="labelChildren"
          name={labelOf(option, blankText)}
          count={countOf(option.value)}
        />
      </Checkbox>
    {/each}
  {:else if facet.type === "tree"}
    <TreeView
      nodes={toNodes(options, blankText)}
      labelText={name}
      hideLabel
      size="compact"
      selectionMode="checkbox"
      bind:expandedIds
      checkedIds={/** @type {any[]} */ (chosen)}
      on:check:change={chooseBranches}
    >
      <svelte:fragment slot="badgeChildren" let:node>
        {#if counts}
          <span class:bx--filter-panel__count={true}
            ><bdi>{countOf(node.id)}</bdi></span
          >
        {/if}
      </svelte:fragment>
    </TreeView>
  {:else if facet.type === "number"}
    {#if bars.length > 0}
      <div
        role="img"
        aria-label={tallest.count > 0
          ? translate("mostResults", {
              name,
              from: formatNumber(tallest.start),
              to: formatNumber(tallest.end),
            })
          : translate("noResults", { name })}
        class:bx--filter-panel__bars={true}
      >
        {#each bars as { start, count, isChosen } (start)}
          <span
            class:bx--filter-panel__bar={true}
            class:bx--filter-panel__bar--chosen={isChosen}
            class:bx--filter-panel__bar--none={count === 0}
            style:block-size="{(count / (tallest.count || 1)) * 100}%"
          ></span>
        {/each}
      </div>
      <div aria-hidden="true" class:bx--filter-panel__edges={true}>
        <span>{formatNumber(bars[0].start)}</span>
        {#if bars.length % 2 === 0}
          <span>{formatNumber(bars[bars.length / 2].start)}</span>
        {/if}
        <span>{formatNumber(bars[bars.length - 1].end)}</span>
      </div>
    {/if}
    <div class:bx--filter-panel__fields={true}>
      <NumberInput
        size="sm"
        hideSteppers
        hideLabel
        allowEmpty
        allowDecimal
        {locale}
        labelText={translate("rangeFrom", { name })}
        placeholder={translate("rangeFrom", { name })}
        value={from === "" ? null : Number(from)}
        on:change={({ detail }) => chooseRange(detail, to)}
      />
      <NumberInput
        size="sm"
        hideSteppers
        hideLabel
        allowEmpty
        allowDecimal
        {locale}
        labelText={translate("rangeTo", { name })}
        placeholder={translate("rangeTo", { name })}
        value={to === "" ? null : Number(to)}
        on:change={({ detail }) => chooseRange(from, detail)}
      />
    </div>
  {:else if facet.type === "date"}
    <DatePicker
      datePickerType="range"
      dateFormat="Y-m-d"
      fullWidth
      {locale}
      minDate={facet.min ?? null}
      maxDate={facet.max ?? null}
      valueFrom={String(from)}
      valueTo={String(to)}
      bind:open={calendarOpen}
      on:change={chooseDays}
      on:close={chooseDays}
    >
      <DatePickerInput
        size="sm"
        hideLabel
        labelText={translate("rangeFrom", { name })}
        placeholder={translate("rangeFrom", { name })}
      />
      <DatePickerInput
        size="sm"
        hideLabel
        labelText={translate("rangeTo", { name })}
        placeholder={translate("rangeTo", { name })}
      />
    </DatePicker>
  {/if}
  {#if query && found.length === 0}
    <p role="status" class:bx--filter-panel__none={true}>
      {translate("noOptions", { search: search.trim() })}
    </p>
  {/if}
  {#if isLong && !query}
    <button
      type="button"
      class:bx--filter-panel__action={true}
      on:click={() => (showsAll = !showsAll)}
      >{showsAll
        ? translate("showFewer", {})
        : translate("showAll", { count: options.length })}</button
    >
  {/if}
</div>
