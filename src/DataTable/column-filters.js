// @ts-check
import { resolvePath } from "./data-table-utils.js";

/**
 * @typedef {object} DataTableFilter
 * @property {string} key - Key of the column; supports nested paths like "contact.company"
 * @property {"eq" | "contains" | "gte" | "lte" | "between"} op - "eq" matches any of the values, and "contains" any text among them, in upper or lower case. "between" includes both of its ends, and an end that is "" has no limit.
 * @property {ReadonlyArray<string | number | boolean>} values
 * @property {boolean} [negated] - Whether the filter leaves out what it matches
 */

/**
 * @typedef {object} FilterableHeader
 * @property {string} key
 * @property {(value: any, filter: DataTableFilter, row: any) => boolean} [matches]
 */

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_LENGTH = 10;
const ZONED_TIME =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}.*(?:Z|[+-]\d{2}:?\d{2})$/i;

/** @param {number} part */
const twoDigits = (part) => String(part).padStart(2, "0");

/** @param {Date} date */
const toDay = (date) =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

/**
 * A time with a zone counts on the reader's day, as a `Date` does.
 * @param {string} text
 */
function dayOf(text) {
  const time = ZONED_TIME.test(text) ? Date.parse(text) : Number.NaN;
  return Number.isNaN(time)
    ? text.slice(0, DATE_LENGTH)
    : toDay(new Date(time));
}

/**
 * The value of a cell in the type of a filter's value, so that numbers and
 * dates from a URL compare as such. A time is left out next to a date alone,
 * or the last day of a range would end as it starts.
 * @param {unknown} cell
 * @param {string | number | boolean} value
 * @returns {[cell: string | number, value: string | number]}
 */
function comparable(cell, value) {
  if (typeof value === "boolean") return [String(cell), String(value)];
  if (typeof cell === "number") return [cell, Number(value)];
  if (cell instanceof Date) {
    if (typeof value === "number") return [cell.getTime(), value];
    if (!DATE.test(value)) return [cell.getTime(), Date.parse(value)];
    return [toDay(cell), value];
  }
  const text = String(cell ?? "");
  if (typeof value === "number") {
    return [text === "" ? Number.NaN : Number(text), value];
  }
  return [DATE.test(value) ? dayOf(text) : text, value];
}

/** @type {Record<DataTableFilter["op"], (cell: unknown, values: ReadonlyArray<string | number | boolean>) => boolean>} */
const TESTS = {
  eq: (cell, values) =>
    values.some((value) => {
      const [a, b] = comparable(cell, value);
      return a === b;
    }),
  contains: (cell, values) => {
    const text = String(cell ?? "").toLowerCase();
    return values.some((value) =>
      text.includes(String(value).trim().toLowerCase()),
    );
  },
  gte: (cell, [from]) => isAtLeast(cell, from),
  lte: (cell, [to]) => isAtMost(cell, to),
  between: (cell, [from, to]) => isAtLeast(cell, from) && isAtMost(cell, to),
};

/** What a filter's `op` can be. */
export const FILTER_OPS = Object.keys(TESTS);

/** @param {unknown} cell */
const isBlank = (cell) => cell === undefined || cell === null || cell === "";

/**
 * @param {unknown} cell
 * @param {string | number | boolean} from
 */
function isAtLeast(cell, from) {
  if (isBlank(cell)) return false;
  const [a, b] = comparable(cell, from);
  return a >= b;
}

/**
 * @param {unknown} cell
 * @param {string | number | boolean} to
 */
function isAtMost(cell, to) {
  if (isBlank(cell)) return false;
  const [a, b] = comparable(cell, to);
  return a <= b;
}

/**
 * Whether a filter has something to match. An empty list, text or range, as
 * from a field without a value, leaves every row. So does an unknown `op`, as
 * from an old address.
 * @param {DataTableFilter} filter
 */
export function isFilterActive({ op, values }) {
  if (!FILTER_OPS.includes(op)) return false;
  if (op === "eq") return values.length > 0;
  return values.some((value) => String(value ?? "").trim() !== "");
}

/**
 * A range without a limit on one end, as the filter for its other end.
 * @param {DataTableFilter} filter
 * @returns {DataTableFilter}
 */
export function closeRange(filter) {
  const [from, to] = filter.values;
  if (filter.op !== "between" || isBlank(from) === isBlank(to)) return filter;
  return isBlank(from)
    ? { ...filter, op: "lte", values: [to] }
    : { ...filter, op: "gte", values: [from] };
}

/**
 * The items of a list, and one blank item for an empty list.
 * @param {unknown} value
 * @returns {ReadonlyArray<unknown>}
 */
export const cellsOf = (value) =>
  Array.isArray(value) && value.length > 0
    ? value
    : [Array.isArray(value) ? undefined : value];

/**
 * An active filter as a test of a cell, for a loop over many rows.
 * @param {DataTableFilter} filter
 * @returns {(value: unknown) => boolean}
 */
export function cellTest(filter) {
  const { op, values, negated = false } = closeRange(filter);
  // Text that is no date is only equal to itself, which a set finds faster.
  const texts =
    op === "eq" &&
    values.every((value) => typeof value === "string" && !DATE.test(value))
      ? new Set(values)
      : undefined;
  /** @param {unknown} cell */
  const test = (cell) =>
    texts && typeof cell === "string"
      ? texts.has(cell)
      : TESTS[op](cell, values);
  return (value) => cellsOf(value).some(test) !== negated;
}

/**
 * Whether a row matches every filter.
 * @param {Record<string, unknown>} row
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {ReadonlyArray<FilterableHeader>} [headers] - The table's headers, for a column with `matches`
 * @returns {boolean}
 */
export function matchesFilters(row, filters, headers = []) {
  return filters.every((filter) => {
    if (!isFilterActive(filter)) return true;
    const value = resolvePath(row, filter.key);
    const matches = headers.find(({ key }) => key === filter.key)?.matches;
    return matches
      ? matches(value, filter, row) !== Boolean(filter.negated)
      : cellTest(filter)(value);
  });
}

/**
 * A cell's value as a filter holds it.
 * @param {unknown} cell
 * @returns {string | number | boolean}
 */
export function toFilterValue(cell) {
  if (cell === undefined || cell === null) return "";
  if (cell instanceof Date) return toDay(cell);
  return typeof cell === "number" || typeof cell === "boolean"
    ? cell
    : String(cell);
}

/**
 * Blank last, numbers by size and text by name.
 * @param {{ value: string | number | boolean }} a
 * @param {{ value: string | number | boolean }} b
 */
function byValue({ value: a }, { value: b }) {
  if (a === "" || b === "") return Number(a === "") - Number(b === "");
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

/**
 * The values of a column, each with the number of rows it has when only the
 * filters of the other columns are on.
 * @param {ReadonlyArray<Record<string, unknown>>} rows
 * @param {string} key
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {ReadonlyArray<FilterableHeader>} [headers]
 * @returns {Array<{ value: string | number | boolean; count: number }>}
 */
export function countValues(rows, key, filters, headers = []) {
  const others = filters.filter((filter) => filter.key !== key);
  /** @type {Map<string | number | boolean, number>} */
  const counts = new Map();
  for (const row of rows) {
    const count = matchesFilters(row, others, headers) ? 1 : 0;
    const values = new Set(cellsOf(resolvePath(row, key)).map(toFilterValue));
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + count);
    }
  }
  return [...counts].map(([value, count]) => ({ value, count })).sort(byValue);
}

/**
 * Give a column one filter in place of those it had, or none.
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {string} key
 * @param {DataTableFilter | null} next
 * @returns {ReadonlyArray<DataTableFilter>}
 */
export function setColumnFilter(filters, key, next) {
  const at = filters.findIndex((filter) => filter.key === key);
  const others = filters.filter((filter) => filter.key !== key);
  if (next) others.splice(at < 0 ? others.length : at, 0, next);
  return others;
}

/**
 * A filter from one value up to another. Either can be blank.
 * @param {string} key
 * @param {string | number | null | undefined} from
 * @param {string | number | null | undefined} to
 * @returns {DataTableFilter | null}
 */
export function rangeFilter(key, from, to) {
  const start = from ?? "";
  const end = to ?? "";
  if (start === "" && end === "") return null;
  if (end === "") return { key, op: "gte", values: [start] };
  if (start === "") return { key, op: "lte", values: [end] };
  return {
    key,
    op: "between",
    values: start <= end ? [start, end] : [end, start],
  };
}
