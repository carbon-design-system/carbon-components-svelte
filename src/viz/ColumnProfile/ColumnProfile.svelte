<script>
  /** @typedef {import("../../DataTable/column-filters.js").DataTableFilter} DataTableFilter */
  /** @typedef {import("./column-profile.js").ColumnProfileBar} ColumnProfileBar */
  /** @typedef {import("./column-profile.js").ColumnProfileData} ColumnProfileData */
  /** @typedef {import("../../DataTable/DataTable.svelte").DataTableHeader<any>} ColumnHeader */

  /**
   * @typedef {"barGroup" | "barName" | "barCount" | "range" | "share" | "others" | "blank" | "allDifferent" | "allMissing" | "missing" | "noneMissing" | "oneValue" | "values"} ColumnProfileTranslationId
   */

  /**
   * @typedef {object} ColumnProfileTranslationParams
   * @property {string} [name] - Name of the column
   * @property {string} [value] - What a bar stands for
   * @property {string} [percent]
   * @property {string} [from]
   * @property {string} [to]
   * @property {number} [count] - Number of rows or values
   * @property {number} [total] - Number of rows of the bar without filters
   */

  /**
   * @event {DataTableFilter | null} select Fires when a bar is picked, with the filter for the column, or `null` when the bar was picked already. In a `DataTable`, the table's `filters` change too, unless its `filter` event is canceled.
   */

  /** @restProps {div} */

  /**
   * Specify the header of the column.
   * @type {ColumnHeader}
   */
  export let header;

  /**
   * Specify all rows, without the filters. Unset, they come from the table.
   * @type {ReadonlyArray<any> | undefined}
   */
  export let rows = undefined;

  /**
   * Specify the filters. Unset, they come from the table.
   * @type {ReadonlyArray<DataTableFilter> | undefined}
   */
  export let filters = undefined;

  /**
   * Specify what the column holds, when a server counts it. `rows` is ignored
   * then.
   * @type {ColumnProfileData | undefined}
   */
  export let profile = undefined;

  /**
   * Specify a BCP 47 locale for numbers and dates. Unset, it is the table's.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    barGroup: "barGroup",
    barName: "barName",
    barCount: "barCount",
    range: "range",
    share: "share",
    others: "others",
    blank: "blank",
    allDifferent: "allDifferent",
    allMissing: "allMissing",
    missing: "missing",
    noneMissing: "noneMissing",
    oneValue: "oneValue",
    values: "values",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: ColumnProfileTranslationId, params: ColumnProfileTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value =
          params[/** @type {keyof ColumnProfileTranslationParams} */ (key)];
        return typeof value === "number" ? formatCount(value) : (value ?? "");
      })
    );
  };

  import { createEventDispatcher, getContext } from "svelte";
  import { readable } from "svelte/store";
  import { setColumnFilter } from "../../DataTable/column-filters.js";
  import { headerText } from "../../DataTable/data-table-utils.js";
  import { displayColumnValue } from "../../DataTable/number-column.js";
  import {
    getDateTimeFormatter,
    getNumberFormatter,
  } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { getTranslateContext } from "../../utils/translate-context.js";
  import { formatShare } from "../utils/format-compact.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { countLeft, isSameFilter, profileColumn } from "./column-profile.js";

  const localeContext = getLocaleContext();

  /** @type {Record<ColumnProfileTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.barGroup]: "{name}, values",
    [translationIds.barName]: "{value}, {count} of {total} rows",
    [translationIds.barCount]: "{value}: {count}",
    [translationIds.range]: "{from} to {to}",
    [translationIds.share]: "{value}, {percent}",
    [translationIds.others]: "{count} others",
    [translationIds.blank]: "Missing",
    [translationIds.allDifferent]: "All different",
    [translationIds.allMissing]: "All missing",
    [translationIds.missing]: "{count} missing",
    [translationIds.noneMissing]: "None missing",
    [translationIds.oneValue]: "1 value",
    [translationIds.values]: "{count} values",
  };

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();
  const table = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Readable<{ filters: ReadonlyArray<DataTableFilter>; headers: ReadonlyArray<any>; rows: ReadonlyArray<any>; locale?: string }>} */
  const tableFilters =
    table?.tableFilters ?? readable({ filters: [], headers: [], rows: [] });

  /** @type {ReadonlyArray<any> | undefined} */
  let readRows;
  /** @type {ColumnHeader | undefined} */
  let readHeader;
  /** @type {ReturnType<typeof profileColumn<any>>} */
  let read = profileColumn([], { key: "" });
  let focusedIndex = 0;
  let pointedIndex = -1;

  $: allRows = rows ?? $tableFilters.rows;
  $: activeFilters = filters ?? $tableFilters.filters;
  $: textLocale = locale ?? $tableFilters.locale ?? $localeContext.locale;
  $: key = String(header.key);
  $: formatCount = (/** @type {number} */ count) =>
    getNumberFormatter(textLocale).format(count);
  // The table's store changes with each filter, and reading a column takes
  // all of its rows.
  $: if (!profile && (allRows !== readRows || header !== readHeader)) {
    readRows = allRows;
    readHeader = header;
    read = profileColumn(allRows, /** @type {any} */ (header));
  }
  $: data = profile ?? read.data;
  $: counts = profile
    ? profile.bars.map((bar) => bar.count ?? bar.total)
    : countLeft(
        allRows,
        read.members,
        key,
        activeFilters,
        $tableFilters.headers,
      );
  $: highest = Math.max(1, ...data.bars.map((bar) => bar.total));
  $: own = activeFilters.filter((filter) => filter.key === key);
  $: bars = data.bars.map((bar, index) => ({
    filter: bar.filter,
    total: bar.total,
    count: counts[index],
    text: textOf(bar, data.type, header, textLocale, translateWithId),
    blank: isBlankBar(bar),
    picked: own.length === 1 && isSameFilter(own[0], bar.filter),
  }));
  $: tabStopIndex = Math.min(focusedIndex, bars.length - 1);
  $: pointed = bars[pointedIndex];
  $: firstFact = pointed
    ? translateWithId("barCount", { value: pointed.text, count: pointed.count })
    : summaryOf(data, bars[0]?.text, header, textLocale, translateWithId);
  $: secondFact = countText(data, translateWithId);

  /** @param {ColumnProfileBar} bar */
  function isBlankBar({ filter }) {
    return (
      !filter.negated && filter.values.length === 1 && filter.values[0] === ""
    );
  }

  /**
   * @param {string | number} from
   * @param {string | number} to
   * @param {ColumnProfileData["type"]} type
   * @param {ColumnHeader} column
   * @param {string | undefined} locale
   * @param {typeof translateWithId} translate
   */
  function rangeText(from, to, type, column, locale, translate) {
    const [first, last] =
      type === "date"
        ? monthsOf(String(from), String(to), locale)
        : [from, to].map((value) =>
            String(displayColumnValue(column, value, locale)),
          );
    return first === last
      ? first
      : translate("range", { from: first, to: last });
  }

  /**
   * A whole year, or years, need no months.
   * @param {string} from
   * @param {string} to
   * @param {string | undefined} locale
   */
  function monthsOf(from, to, locale) {
    const isYears = from.endsWith("-01-01") && to.endsWith("-12-31");
    const formatter = getDateTimeFormatter(locale, {
      year: "numeric",
      month: isYears ? undefined : "short",
      timeZone: "UTC",
    });
    return [from, to].map((day) => formatter.format(new Date(day)));
  }

  /**
   * @param {ColumnProfileBar} bar
   * @param {ColumnProfileData["type"]} type
   * @param {ColumnHeader} column
   * @param {string | undefined} locale
   * @param {typeof translateWithId} translate
   */
  function textOf(bar, type, column, locale, translate) {
    if (isBlankBar(bar)) return translate("blank", {});
    if (bar.others) return translate("others", { count: bar.others });
    const [first, last = first] = bar.range ?? bar.filter.values;
    if (bar.filter.op === "between") {
      return rangeText(
        /** @type {string | number} */ (first),
        /** @type {string | number} */ (last),
        type,
        column,
        locale,
        translate,
      );
    }
    return String(displayColumnValue(column, first, locale));
  }

  /**
   * @param {ColumnProfileData} data
   * @param {string | undefined} mostCommon
   * @param {ColumnHeader} column
   * @param {string | undefined} locale
   * @param {typeof translateWithId} translate
   */
  function summaryOf(data, mostCommon, column, locale, translate) {
    const { type, total, missing, extent, bars } = data;
    if (total === 0) return "";
    if (missing === total) return translate("allMissing", {});
    if (extent) {
      const [from, to] = extent;
      return rangeText(from, to, type, column, locale, translate);
    }
    if (bars.length === 0) return translate("allDifferent", {});
    const share = bars[0].total / total;
    return translate("share", {
      value: mostCommon,
      percent: formatShare(share, Math.round(share * 100), locale),
    });
  }

  /**
   * @param {ColumnProfileData} data
   * @param {typeof translateWithId} translate
   */
  function countText({ type, total, missing, distinct, bars }, translate) {
    if (missing === total) return "";
    if (missing > 0) return translate("missing", { count: missing });
    if (type !== "text" || bars.length === 0) {
      return translate("noneMissing", {});
    }
    return distinct === 1
      ? translate("oneValue", {})
      : translate("values", { count: distinct });
  }

  /** @param {number} index */
  function select(index) {
    focusedIndex = index;
    const { filter, picked } = bars[index];
    const next = picked ? null : filter;
    if (!filters) {
      table?.setFilters(setColumnFilter(activeFilters, key, next));
    }
    dispatch("select", next);
  }
</script>

{#if !header.empty}
  <div {...$$restProps} class:bx--viz-column-profile={true}>
    <div
      class:bx--viz-column-profile__bars={true}
      class:bx--viz-column-profile__bars--filtered={own.length > 0}
      role={bars.length > 0 ? "group" : undefined}
      aria-label={bars.length > 0
        ? translateWithId("barGroup", { name: headerText(header) })
        : undefined}
      use:rovingButtons={{
        enabled: bars.length > 0,
        selector: ".bx--viz-column-profile__bar",
        orientation: "horizontal",
        getActiveIndex: () => tabStopIndex,
        onMove: (index) => {
          focusedIndex = index;
        },
      }}
    >
      {#each bars as { filter, total, count, text, blank, picked }, index (JSON.stringify(filter.values))}
        <button
          type="button"
          class:bx--viz-column-profile__bar={true}
          class:bx--viz-column-profile__bar--blank={blank}
          aria-pressed={picked}
          aria-label={translateWithId("barName", { value: text, count, total })}
          tabindex={index === tabStopIndex ? 0 : -1}
          style:--bx-viz-pct={(100 * total) / highest}
          on:click={() => select(index)}
          on:mouseenter={() => {
            pointedIndex = index;
          }}
          on:mouseleave={() => {
            pointedIndex = -1;
          }}
          on:focus={() => {
            focusedIndex = index;
            pointedIndex = index;
          }}
          on:blur={() => {
            pointedIndex = -1;
          }}
        >
          <span class:bx--viz-column-profile__all={true}>
            <span
              class:bx--viz-column-profile__left={true}
              style:--bx-viz-pct={total > 0 ? (100 * count) / total : 0}
            ></span>
          </span>
        </button>
      {/each}
    </div>
    <div dir="auto" class:bx--viz-column-profile__fact={true} use:overflowTitle>
      {firstFact}
    </div>
    <div dir="auto" class:bx--viz-column-profile__fact={true} use:overflowTitle>
      {secondFact}
    </div>
  </div>
{/if}
