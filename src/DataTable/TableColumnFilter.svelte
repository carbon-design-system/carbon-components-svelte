<script>
  /** @restProps {form} */

  /** @typedef {import("./column-filters.js").DataTableFilter} DataTableFilter */

  /**
   * @typedef {"filterForm" | "findValue" | "noValues" | "blankValue" | "rangeFrom" | "rangeTo" | "textContains" | "isNot" | "isNotFrom" | "isNotUpTo" | "isNotInRange" | "doesNotContain" | "removeFilter" | "clearFilter" | "applyFilter"} TableColumnFilterTranslationId
   */

  /**
   * Specify the values of a column with `filter: "list"`, and the number of
   * rows of each. Unset, they come from the table's rows. Set it when the
   * table has only one page of them.
   * @type {ReadonlyArray<{ value: string | number | boolean; count?: number }> | undefined}
   */
  export let options = undefined;

  /**
   * Specify a BCP 47 locale for the numbers in the fields and the calendar.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    filterForm: "filterForm",
    findValue: "findValue",
    noValues: "noValues",
    blankValue: "blankValue",
    rangeFrom: "rangeFrom",
    rangeTo: "rangeTo",
    textContains: "textContains",
    isNot: "isNot",
    isNotFrom: "isNotFrom",
    isNotUpTo: "isNotUpTo",
    isNotInRange: "isNotInRange",
    doesNotContain: "doesNotContain",
    removeFilter: "removeFilter",
    clearFilter: "clearFilter",
    applyFilter: "applyFilter",
  });

  /**
   * Override the texts of the form. `name` is the name of the column, and
   * `search` the text in the search field. `value`, `from` and `to` are the
   * values of a negated filter, as text. Unset, it uses
   * `setTranslateContext`, which receives the same id and `params`, then
   * English.
   * @type {(id: TableColumnFilterTranslationId, params: { name: string; search: string; value?: string; from?: string; to?: string }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(
        /\{(\w+)\}/g,
        (_, key) => params[/** @type {keyof typeof params} */ (key)] ?? "",
      )
    );
  };

  import { getContext, tick } from "svelte";
  import { readable, writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";
  import Popover from "../Popover/Popover.svelte";
  import Search from "../Search/Search.svelte";
  import Tag from "../Tag/Tag.svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import { deepEqual } from "../utils/deep-equal.js";
  import { initialFocus } from "../utils/focus.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import {
    closeRange,
    countValues,
    isFilterActive,
    rangeFilter,
    setColumnFilter,
  } from "./column-filters.js";
  import { headerText } from "./data-table-utils.js";
  import { displayColumnValue } from "./number-column.js";

  const localeContext = getLocaleContext();

  const translate = getTranslateContext();

  /** @type {Record<TableColumnFilterTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.filterForm]: "Filter by {name}",
    [translationIds.findValue]: "Find a value",
    [translationIds.noValues]: "No values match “{search}”.",
    [translationIds.blankValue]: "Blank",
    [translationIds.rangeFrom]: "From",
    [translationIds.rangeTo]: "To",
    [translationIds.textContains]: "{name} contains",
    [translationIds.isNot]: "Is not {value}",
    [translationIds.isNotFrom]: "Is not from {from}",
    [translationIds.isNotUpTo]: "Is not up to {to}",
    [translationIds.isNotInRange]: "Is not {from} to {to}",
    [translationIds.doesNotContain]: "Does not contain “{value}”",
    [translationIds.removeFilter]: "Remove filter",
    [translationIds.clearFilter]: "Clear",
    [translationIds.applyFilter]: "Apply",
  };

  /** The list has a search field from this many values on. */
  const SEARCH_FROM = 8;

  const table = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Readable<{ filters: ReadonlyArray<DataTableFilter>; headers: ReadonlyArray<import("./DataTable.svelte").DataTableHeader<any>>; rows: ReadonlyArray<any>; locale?: string }>} */
  const tableFilters =
    table?.tableFilters ?? readable({ filters: [], headers: [], rows: [] });
  const menu = getContext("carbon:TableColumnMenu");
  /** @type {import("svelte/store").Readable<import("./DataTable.svelte").DataTableHeader<any> | undefined>} */
  const header = menu?.header ?? readable(undefined);
  /** @type {import("svelte/store").Writable<boolean>} */
  const open = menu?.filterOpen ?? writable(false);
  /** @type {import("svelte/store").Readable<"start" | "end">} */
  const menuEdge = menu?.menuEdge ?? readable("end");

  /** @type {null | HTMLFormElement} */
  let form = null;
  /** @type {ReadonlyArray<string | number | boolean>} */
  let picked = [];
  let text = "";
  let search = "";
  /** @type {null | number} */
  let fromNumber = null;
  /** @type {null | number} */
  let toNumber = null;
  let fromDate = "";
  let toDate = "";

  $: ({ filters, headers, rows } = $tableFilters);
  $: numberLocale = locale ?? $tableFilters.locale;
  $: key = String($header?.key ?? "");
  $: name = $header ? headerText($header) : "";
  $: kind = formOf($header);
  $: own = filters.filter((filter) => filter.key === key);
  $: current = own.find((filter) => !filter.negated && isFilterActive(filter));
  // The form can't edit these, so it only names them.
  $: negated = own.filter((filter) => filter.negated && isFilterActive(filter));
  // Only an open form needs the values, and finding them reads every row.
  $: values =
    $open && kind === "list"
      ? withPicked(options ?? countValues(rows, key, filters, headers), picked)
      : [];
  $: found = values
    .map((option) => ({
      ...option,
      label: labelOf(option.value, $header, numberLocale, blankText),
    }))
    .filter(({ label }) =>
      label.toLowerCase().includes(search.trim().toLowerCase()),
    );
  $: params = { name, search: search.trim() };
  $: blankText = translateWithId("blankValue", params);
  $: if ($open) start();

  /** @param {import("./DataTable.svelte").DataTableHeader<any> | undefined} header */
  function formOf(header) {
    return header && "filter" in header ? header.filter : undefined;
  }

  /** Every opening starts from the filter that the table has. */
  async function start() {
    const { op = undefined, values = [] } = current ? closeRange(current) : {};
    const [first, last] = values;
    const from = op === "lte" ? undefined : first;
    const to = op === "gte" ? undefined : (last ?? first);
    picked = op === "eq" ? values : [];
    text = op === "contains" ? String(first ?? "") : "";
    search = "";
    fromNumber = from === undefined ? null : Number(from);
    toNumber = to === undefined ? null : Number(to);
    fromDate = String(from ?? "");
    toDate = String(to ?? "");
    await tick();
    initialFocus({ container: form })?.focus({ preventScroll: true });
  }

  /**
   * A value of the filter that no row has stays in the list, or it would be
   * lost on the next change.
   * @param {ReadonlyArray<{ value: string | number | boolean; count?: number }>} options
   * @param {ReadonlyArray<string | number | boolean>} picked
   */
  function withPicked(options, picked) {
    const missing = picked.filter(
      (item) => !options.some(({ value }) => isSame(value, item)),
    );
    return [...options, ...missing.map((value) => ({ value, count: 0 }))];
  }

  /**
   * A value from a URL is text.
   * @param {string | number | boolean} a
   * @param {string | number | boolean} b
   */
  function isSame(a, b) {
    return String(a) === String(b);
  }

  /**
   * @param {string | number | boolean} value
   * @param {import("./DataTable.svelte").DataTableHeader<any> | undefined} header
   * @param {string | undefined} locale
   * @param {string} blank
   */
  function labelOf(value, header, locale, blank) {
    if (value === "") return blank;
    return String(displayColumnValue(header, value, locale));
  }

  /**
   * @param {DataTableFilter} filter
   * @param {unknown[]} _changes
   */
  function negatedText(filter, _changes) {
    const { op, values } = closeRange(filter);
    const texts = values.map((value) =>
      op === "contains"
        ? String(value)
        : labelOf(value, $header, numberLocale, blankText),
    );
    const [first, last] = texts;
    const value = texts.join(", ");
    switch (op) {
      case "contains":
        return translateWithId("doesNotContain", { ...params, value });
      case "gte":
        return translateWithId("isNotFrom", { ...params, from: first });
      case "lte":
        return translateWithId("isNotUpTo", { ...params, to: first });
      case "between":
        return translateWithId("isNotInRange", {
          ...params,
          from: first,
          to: last,
        });
      default:
        return translateWithId("isNot", { ...params, value });
    }
  }

  /** @param {string | number | boolean} value */
  function toggle(value) {
    const others = picked.filter((item) => !isSame(item, value));
    picked = others.length < picked.length ? others : [...picked, value];
  }

  /** @returns {DataTableFilter | null} */
  function read() {
    if (kind === "number") return rangeFilter(key, fromNumber, toNumber);
    if (kind === "date") return rangeFilter(key, fromDate, toDate);
    if (kind === "text") {
      const value = text.trim();
      return value === "" ? null : { key, op: "contains", values: [value] };
    }
    // In the order of the list, not the one they were checked in.
    const checked = values
      .map(({ value }) => value)
      .filter((value) => picked.some((item) => isSame(item, value)));
    return checked.length === 0 ? null : { key, op: "eq", values: checked };
  }

  /** @param {ReadonlyArray<DataTableFilter>} next */
  function setFilters(next) {
    menu?.closeFilter();
    if (!deepEqual(next, filters)) table?.setFilters(next);
  }

  /** An empty or unchanged form leaves a negated filter as it was. */
  function apply() {
    const filter = read();
    if (!filter) {
      setFilters(filters.filter((item) => item.key !== key || item.negated));
    } else if (deepEqual(filter, current)) {
      setFilters(filters);
    } else {
      setFilters(setColumnFilter(filters, key, filter));
    }
  }

  /**
   * Enter in a date field reads the date, and doesn't submit the form.
   * @param {KeyboardEvent} event
   */
  async function submitDate(event) {
    const { key, target } = event;
    if (key !== "Enter" || !(target instanceof HTMLInputElement)) return;
    if (!target.matches(".bx--date-picker__input")) return;
    await tick();
    apply();
  }
</script>

{#if menu && kind}
  <Popover
    open={$open}
    portalPopover
    closeOnEscape
    closeOnOutsideClick
    align={$menuEdge === "start" ? "bottom-start" : "bottom-end"}
    on:close={() => menu.closeFilter()}
  >
    <form
      bind:this={form}
      novalidate
      aria-label={translateWithId("filterForm", params)}
      {...$$restProps}
      class:bx--table-column-filter={true}
      on:submit|preventDefault={apply}
      on:keydown={submitDate}
    >
      {#if negated.length > 0}
        <div class:bx--table-column-filter__negated={true}>
          {#each negated as filter (filter)}
            <Tag
              filter
              type="high-contrast"
              maxWidth="100%"
              title={translateWithId("removeFilter", params)}
              on:close={() =>
                setFilters(filters.filter((item) => item !== filter))}
              >{negatedText(filter, [
                $header,
                numberLocale,
                blankText,
                translateWithId,
                params,
              ])}</Tag
            >
          {/each}
        </div>
      {/if}
      <div
        class:bx--table-column-filter__fields={true}
        class:bx--table-column-filter__fields--date={kind === "date"}
      >
        {#if kind === "list"}
          {#if values.length >= SEARCH_FROM}
            <Search
              size="sm"
              labelText={translateWithId("findValue", params)}
              placeholder={translateWithId("findValue", params)}
              bind:value={search}
            />
          {/if}
          <fieldset class:bx--table-column-filter__list={true}>
            <legend class:bx--label={true}>{name}</legend>
            <div class:bx--table-column-filter__options={true}>
              {#each found as { value, count, label } (value)}
                {@const checked = picked.some((item) => isSame(item, value))}
                <div class:bx--table-column-filter__option={true}>
                  <Checkbox
                    noMargin
                    labelText={label}
                    {checked}
                    disabled={count === 0 && !checked}
                    on:change={() => toggle(value)}
                  />
                  {#if count !== undefined}
                    <span
                      aria-hidden="true"
                      class:bx--table-column-filter__count={true}
                      >{count.toLocaleString(
                        locale ?? $localeContext.locale ?? "en-US",
                      )}</span
                    >
                  {/if}
                </div>
              {:else}
                <p class:bx--table-column-filter__none={true}>
                  {translateWithId("noValues", params)}
                </p>
              {/each}
            </div>
          </fieldset>
        {:else if kind === "number"}
          <NumberInput
            hideSteppers
            allowEmpty
            allowDecimal
            {locale}
            labelText={translateWithId("rangeFrom", params)}
            bind:value={fromNumber}
          />
          <NumberInput
            hideSteppers
            allowEmpty
            allowDecimal
            {locale}
            labelText={translateWithId("rangeTo", params)}
            bind:value={toNumber}
          />
        {:else if kind === "date"}
          <DatePicker
            inline
            fullWidth
            datePickerType="range"
            dateFormat="Y-m-d"
            {locale}
            bind:valueFrom={fromDate}
            bind:valueTo={toDate}
          >
            <DatePickerInput
              labelText={translateWithId("rangeFrom", params)}
              placeholder="yyyy-mm-dd"
            />
            <DatePickerInput
              labelText={translateWithId("rangeTo", params)}
              placeholder="yyyy-mm-dd"
            />
          </DatePicker>
        {:else}
          <TextInput
            labelText={translateWithId("textContains", params)}
            bind:value={text}
          />
        {/if}
      </div>
      <div class:bx--table-column-filter__actions={true}>
        <Button
          kind="secondary"
          size="field"
          disabled={own.length === 0}
          on:click={() => setFilters(setColumnFilter(filters, key, null))}
          >{translateWithId("clearFilter", params)}</Button
        >
        <Button type="submit" size="field"
          >{translateWithId("applyFilter", params)}</Button
        >
      </div>
    </form>
  </Popover>
{/if}
