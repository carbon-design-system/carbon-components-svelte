// @ts-check
// What FilterPanel shows for a list of filters, and the counts beside it. No
// DOM, so a server can filter, count and read an address with it.
import {
  cellsOf,
  cellTest,
  closeRange,
  isFilterActive,
  rangeFilter,
  toFilterValue,
} from "../DataTable/column-filters.js";
import { resolvePath } from "../DataTable/data-table-utils.js";

/**
 * @typedef {import("../DataTable/column-filters.js").DataTableFilter} DataTableFilter
 * @typedef {import("./filter-model.js").Facet} Facet
 * @typedef {import("./filter-model.js").FacetOption} FacetOption
 * @typedef {import("./filter-model.js").FacetCounts} FacetCounts
 * @typedef {DataTableFilter["values"][number]} FilterValue
 */

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const RANGE_SEPARATOR = "..";
const CONTAINS_SUFFIX = ".contains";

/**
 * The facets as written. The types keep each `type` as its literal.
 * @template {ReadonlyArray<Facet>} F
 * @param {F} facets
 * @returns {F}
 */
export function defineFacets(facets) {
  return facets;
}

/** @param {Facet} facet */
const isRangeFacet = ({ type }) => type === "number" || type === "date";

/**
 * @param {Facet} facet
 * @param {any} record
 */
const readCell = (facet, record) =>
  facet.getValue ? facet.getValue(record) : resolvePath(record, facet.key);

/**
 * @param {ReadonlyArray<Facet>} facets
 * @param {ReadonlyArray<DataTableFilter>} filters
 */
function compileFilters(facets, filters) {
  return filters.filter(isFilterActive).map((filter) => ({
    key: filter.key,
    at: facets.findIndex((facet) => facet.key === filter.key),
    test: cellTest(filter),
  }));
}

/**
 * The records that match every filter. A filter without a facet reads the
 * record's own property.
 * @template T
 * @param {ReadonlyArray<T>} records
 * @param {ReadonlyArray<Facet>} facets
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @returns {T[]}
 */
export function filterRecords(records, facets, filters) {
  const tests = compileFilters(facets, filters);
  return records.filter((record) =>
    tests.every(({ key, at, test }) =>
      test(
        at < 0
          ? resolvePath(/** @type {any} */ (record), key)
          : readCell(facets[at], record),
      ),
    ),
  );
}

/**
 * The values of an option: its own, or those of the options below it.
 * @param {FacetOption} option
 * @returns {ReadonlyArray<FilterValue>}
 */
export function optionValues(option) {
  return option.children?.length
    ? option.children.flatMap(optionValues)
    : [option.value];
}

/**
 * Every value below an option, with the options it counts for.
 * @param {ReadonlyArray<FacetOption>} options
 * @param {ReadonlyArray<string>} above
 * @returns {Array<[value: string, counted: ReadonlyArray<string>]>}
 */
function countedOptions(options, above = []) {
  return options.flatMap(({ value, children }) => {
    const path = [...above, String(value)];
    return children?.length
      ? countedOptions(children, path)
      : [[String(value), path]];
  });
}

/**
 * Returns the function that lists what a cell counts for in its facet, or
 * `null` when the facet has no counts.
 * @param {Facet} facet
 * @returns {null | ((cell: unknown) => ReadonlyArray<string>)}
 */
function countKeys(facet) {
  if (facet.type === "date") return null;
  if (facet.type === "number") {
    const { edges } = facet;
    if (!edges) return null;
    const starts = edges.slice(0, -1);
    return (cell) => {
      const number =
        cell === null || cell === "" ? Number.NaN : Number(cell ?? Number.NaN);
      if (Number.isNaN(number)) return [];
      let bar = starts.length - 1;
      while (bar > 0 && number < starts[bar]) bar -= 1;
      return [String(starts[bar])];
    };
  }
  const paths =
    facet.type === "tree" ? new Map(countedOptions(facet.options)) : undefined;
  return (cell) => {
    const value = String(toFilterValue(cell));
    return paths ? (paths.get(value) ?? []) : [value];
  };
}

/** @param {Map<string, number>} tally @param {string} key */
const addOne = (tally, key) => tally.set(key, (tally.get(key) ?? 0) + 1);

/**
 * How many records match, and how many each option has with the filters of
 * the other facets on.
 *
 * It takes one pass. A record that fails no filter counts for every facet,
 * and one that fails only the filters of a single facet counts for that one.
 * @param {ReadonlyArray<any>} records
 * @param {ReadonlyArray<Facet>} facets
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @returns {{ total: number; counts: FacetCounts }}
 */
export function facetCounts(records, facets, filters) {
  const tests = compileFilters(facets, filters);
  const columns = facets.map((facet) => ({
    keysOf: countKeys(facet),
    // Each choice narrows such a facet, so its own filters count too.
    isNarrowing: facet.type === "list" && facet.match === "all",
    tally: /** @type {Map<string, number>} */ (new Map()),
  }));
  /** @type {unknown[]} */
  const cells = new Array(facets.length);
  let total = 0;

  records: for (const record of records) {
    for (let i = 0; i < facets.length; i++) {
      cells[i] = readCell(facets[i], record);
    }
    let failed = -1;
    for (const { key, at, test } of tests) {
      if (test(at < 0 ? resolvePath(record, key) : cells[at])) continue;
      if (at < 0 || (failed >= 0 && failed !== at)) continue records;
      failed = at;
    }
    if (failed < 0) total += 1;
    for (let i = 0; i < columns.length; i++) {
      const { keysOf, isNarrowing, tally } = columns[i];
      if (!keysOf || (failed >= 0 && (failed !== i || isNarrowing))) continue;
      const cell = cells[i];
      if (Array.isArray(cell) && cell.length > 1) {
        for (const key of new Set(cell.flatMap(keysOf))) addOne(tally, key);
      } else {
        for (const key of keysOf(cellsOf(cell)[0])) addOne(tally, key);
      }
    }
  }

  return {
    total,
    counts: Object.fromEntries(
      columns.flatMap(({ keysOf, tally }, i) =>
        keysOf ? [[facets[i].key, Object.fromEntries(tally)]] : [],
      ),
    ),
  };
}

/**
 * The facets, with `options` read from the records where a `"list"` or
 * `"radio"` facet has none: the most common value first.
 * @param {ReadonlyArray<any>} records
 * @param {ReadonlyArray<Facet>} facets
 * @returns {Facet[]}
 */
export function deriveFacetOptions(records, facets) {
  const { counts } = facetCounts(records, facets, []);
  return facets.map((facet) => {
    if ((facet.type !== "list" && facet.type !== "radio") || facet.options) {
      return facet;
    }
    const options = Object.entries(counts[facet.key])
      .sort(([a, m], [b, n]) => n - m || a.localeCompare(b))
      .map(([value]) => ({ value }));
    return { ...facet, options };
  });
}

/**
 * The filters of a facet that its controls can show, and the others: one that
 * is negated, for example.
 * @param {Facet} facet
 * @param {ReadonlyArray<DataTableFilter>} filters
 */
export function splitFilters(facet, filters) {
  const own = filters.filter(
    (filter) => filter.key === facet.key && isFilterActive(filter),
  );
  /** @param {DataTableFilter} filter */
  const isEditable = ({ op, values, negated }) => {
    if (negated || op === "contains") return false;
    if (isRangeFacet(facet)) return op !== "eq" || values.length === 1;
    return op === "eq" && (facet.type !== "radio" || values.length === 1);
  };
  return {
    editable: own.filter(isEditable),
    locked: own.filter((filter) => !isEditable(filter)),
  };
}

/**
 * Both ends of the filters of a range, blank without a limit.
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @returns {[from: FilterValue, to: FilterValue]}
 */
export function rangeOf(filters) {
  /** @type {[from: FilterValue, to: FilterValue]} */
  const range = ["", ""];
  for (const filter of filters) {
    const { op, values } = closeRange(filter);
    if (op !== "lte") range[0] = values[0];
    if (op !== "gte") range[1] = values.at(-1) ?? "";
  }
  return range;
}

/**
 * The filters with those of one key replaced, in their place.
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {string} key
 * @param {ReadonlyArray<DataTableFilter>} next
 * @returns {ReadonlyArray<DataTableFilter>}
 */
export function replaceFilters(filters, key, next) {
  const at = filters.findIndex((filter) => filter.key === key);
  const others = filters.filter((filter) => filter.key !== key);
  others.splice(at < 0 ? others.length : at, 0, ...next);
  return others;
}

/** @param {FacetOption} option */
export const optionLabel = ({ value, label }) => label ?? String(value);

/**
 * The options of a facet that `values` choose. In a tree, an option stands
 * for all below it. A value that no option has, as from an old address,
 * keeps its own text.
 * @param {ReadonlyArray<FacetOption>} options
 * @param {ReadonlyArray<FilterValue>} values
 * @returns {Array<{ label: string; values: ReadonlyArray<FilterValue> }>}
 */
export function chosenOptions(options, values) {
  const chosen = new Set(values.map(String));
  /**
   * @param {FacetOption} option
   * @returns {Array<{ label: string; values: ReadonlyArray<FilterValue> }>}
   */
  const collect = (option) => {
    const own = optionValues(option);
    return own.every((value) => chosen.has(String(value)))
      ? [{ label: optionLabel(option), values: own }]
      : (option.children?.flatMap(collect) ?? []);
  };
  const known = new Set(options.flatMap(optionValues).map(String));
  return [
    ...options.flatMap(collect),
    ...values
      .filter((value) => !known.has(String(value)))
      .map((value) => ({ label: String(value), values: [value] })),
  ];
}

/**
 * The filters as query parameters: `status=open&status=held`,
 * `amount=10..50`, `amount=10..`, `-status=draft` for a negated one and
 * `sender.contains=ltd`. Filters without a facet are left out.
 * @param {ReadonlyArray<Facet>} facets
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {{ prefix?: string }} [options]
 * @returns {URLSearchParams}
 */
export function filtersToSearchParams(facets, filters, { prefix = "" } = {}) {
  const params = new URLSearchParams();
  for (const filter of filters) {
    if (!isFilterActive(filter)) continue;
    if (!facets.some(({ key }) => key === filter.key)) continue;
    const { key, op, values, negated } = closeRange(filter);
    const name = `${negated ? "-" : ""}${prefix}${key}`;
    if (op === "gte") params.append(name, `${values[0]}${RANGE_SEPARATOR}`);
    else if (op === "lte")
      params.append(name, `${RANGE_SEPARATOR}${values[0]}`);
    else if (op === "between")
      params.append(name, values.join(RANGE_SEPARATOR));
    else {
      const suffix = op === "contains" ? CONTAINS_SUFFIX : "";
      for (const value of values) params.append(name + suffix, String(value));
    }
  }
  return params;
}

/**
 * One end of a range from an address, or `null` for text that is no number or
 * day.
 * @param {Facet} facet
 * @param {string} text
 * @returns {string | number | null}
 */
function readEnd(facet, text) {
  if (text === "") return "";
  if (facet.type === "number") {
    const number = Number(text);
    return Number.isNaN(number) ? null : number;
  }
  return DATE.test(text) && !Number.isNaN(Date.parse(text)) ? text : null;
}

/**
 * @param {Facet} facet
 * @param {string} text
 */
function readRange(facet, text) {
  const [from, to = from] = text.split(RANGE_SEPARATOR);
  const ends = [readEnd(facet, from.trim()), readEnd(facet, to.trim())];
  return ends.includes(null) ? null : rangeFilter(facet.key, ends[0], ends[1]);
}

/**
 * The values of a facet from an address, in the type of its options.
 * @param {Facet} facet
 * @param {ReadonlyArray<string>} texts
 * @returns {DataTableFilter[]}
 */
function readValues(facet, texts) {
  const options = "options" in facet ? (facet.options ?? []) : [];
  const known = new Map(
    options.flatMap(optionValues).map((value) => [String(value), value]),
  );
  const values = texts.map((text) => known.get(text) ?? text);
  return facet.type === "list" && facet.match === "all"
    ? values.map((value) => ({ key: facet.key, op: "eq", values: [value] }))
    : [{ key: facet.key, op: "eq", values }];
}

/**
 * The filters in query parameters. It reads only the names of the facets. A
 * value that no option has is kept, so people see it and can remove it.
 * @param {ReadonlyArray<Facet>} facets
 * @param {URLSearchParams | string} params
 * @param {{ prefix?: string }} [options]
 * @returns {DataTableFilter[]}
 */
export function filtersFromSearchParams(facets, params, { prefix = "" } = {}) {
  const search = new URLSearchParams(params);
  return facets.flatMap((facet) =>
    [false, true].flatMap((negated) => {
      const name = `${negated ? "-" : ""}${prefix}${facet.key}`;
      const texts = search.getAll(name);
      const contained = search.getAll(name + CONTAINS_SUFFIX);
      /** @type {Array<DataTableFilter | null>} */
      const found = isRangeFacet(facet)
        ? texts.map((text) => readRange(facet, text))
        : readValues(facet, texts);
      if (contained.length > 0) {
        found.push({ key: facet.key, op: "contains", values: contained });
      }
      return found.flatMap((filter) => {
        if (!filter || !isFilterActive(filter)) return [];
        return [negated ? { ...filter, negated } : filter];
      });
    }),
  );
}
