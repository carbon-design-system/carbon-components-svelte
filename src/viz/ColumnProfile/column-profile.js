// @ts-check
import {
  cellsOf,
  dayOf,
  isFilterActive,
  rowTest,
  toFilterValue,
} from "../../DataTable/column-filters.js";
import { resolvePath } from "../../DataTable/data-table-utils.js";
import { bin } from "../utils/bin.js";

/** @typedef {import("../../DataTable/column-filters.js").DataTableFilter} DataTableFilter */
/** @typedef {import("../../DataTable/column-filters.js").FilterableHeader} FilterableHeader */
/** @typedef {import("./column-profile.d.ts").ColumnProfileBar} ColumnProfileBar */
/** @typedef {import("./column-profile.d.ts").ColumnProfileData} ColumnProfileData */

const MAX_RANGES = 12;
const MAX_VALUES = 8;
/** A filter with more values than this names those that it leaves out. */
const MAX_LISTED = 12;
const MAX_DIGITS = 12;
const TOLERANCE = 0.01;
/** Months, quarters, half years and years. */
const MONTH_STEPS = [1, 3, 6, 12, 24, 60, 120, 240, 600, 1200];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** @param {number} value */
function decimals(value) {
  const [digits, exponent = "0"] = String(value).split("e");
  const length = digits.split(".")[1]?.length ?? 0;
  return Math.max(0, length - Number(exponent));
}

/**
 * The last whole number before `value`, which can be a hair off one.
 * @param {number} value
 */
function lastBefore(value) {
  const nearest = Math.round(value);
  return Math.abs(value - nearest) < TOLERANCE
    ? nearest - 1
    : Math.floor(value);
}

/**
 * Ranges with round edges. A filter includes both of its ends, so a range
 * ends one step of the column's precision before the next one starts.
 * @param {string} key
 * @param {ReadonlyArray<number>} values
 * @param {number} min
 * @param {number} max
 * @returns {ColumnProfileBar[]}
 */
function numberBars(key, values, min, max) {
  const digits = Math.floor(Math.log10(Math.max(-min, max, 1)));
  // No more than a double holds, or 1.1 * 3 would make a step of 1e-16.
  const precision = Math.min(
    values.reduce((most, value) => Math.max(most, decimals(value)), 0),
    Math.max(0, MAX_DIGITS - digits),
  );
  const whole = precision === 0;
  if (min === max || (whole && max - min < MAX_RANGES)) {
    return Array.from({ length: max - min + 1 }, (_, i) => ({
      filter: { key, op: "eq", values: [min + i] },
      total: 0,
    }));
  }
  const perUnit = 10 ** precision;
  let count = MAX_RANGES;
  let bins = bin(values, { bins: count });
  while (
    count > 1 &&
    (bins.length > MAX_RANGES ||
      (bins[0].x1 - bins[0].x0) * perUnit < 2 - TOLERANCE)
  ) {
    count -= 1;
    bins = bin(values, { bins: count });
  }
  return bins.map(({ x0, x1 }, i) => {
    // An edge at zero can come back as 5e-17.
    const from = Number(x0.toFixed(precision + 2));
    const to = Number(x1.toFixed(precision + 2));
    const last =
      i === bins.length - 1 ? to : lastBefore(to * perUnit) / perUnit;
    return {
      filter: { key, op: "between", values: [from, last] },
      range: [from, to],
      total: 0,
    };
  });
}

/**
 * @param {number} month - Months since the year 0
 * @param {number} day - `0` is the last day of the month before
 */
function isoDay(month, day) {
  const date = new Date(0);
  // `Date.UTC` reads the years 0 to 99 as 1900 to 1999.
  date.setUTCFullYear(Math.floor(month / 12), month % 12, day);
  return date.toISOString().slice(0, 10);
}

/** @param {string} day */
const isDay = (day) => DAY.test(day) && !Number.isNaN(Date.parse(day));

/** @param {string} day */
const monthOf = (day) =>
  Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;

/**
 * @param {string} key
 * @param {string} min
 * @param {string} max
 * @returns {ColumnProfileBar[]}
 */
function dateBars(key, min, max) {
  const first = monthOf(min);
  const last = monthOf(max);
  /** @param {number} step */
  const count = (step) =>
    Math.floor(last / step) - Math.floor(first / step) + 1;
  const step =
    MONTH_STEPS.find((step) => count(step) <= MAX_RANGES) ??
    MONTH_STEPS[MONTH_STEPS.length - 1];
  const start = Math.floor(first / step) * step;
  return Array.from({ length: count(step) }, (_, i) => {
    const from = start + i * step;
    return {
      filter: {
        key,
        op: "between",
        values: [isoDay(from, 1), isoDay(from + step, 0)],
      },
      total: 0,
    };
  });
}

/**
 * The most common values, and the others as one bar.
 * @param {string} key
 * @param {ReadonlyMap<string | number | boolean, number>} counts
 * @returns {ColumnProfileBar[]}
 */
function valueBars(key, counts) {
  const values = [...counts]
    .sort(
      ([a, countA], [b, countB]) =>
        countB - countA ||
        String(a).localeCompare(String(b), undefined, { numeric: true }),
    )
    .map(([value]) => value);
  const shown =
    values.length > MAX_VALUES ? values.slice(0, MAX_VALUES - 1) : values;
  /** @type {ColumnProfileBar[]} */
  const bars = shown.map((value) => ({
    filter: { key, op: "eq", values: [value] },
    total: 0,
  }));
  const others = values.slice(shown.length);
  if (others.length > 0) {
    bars.push({
      filter:
        others.length > MAX_LISTED
          ? { key, op: "eq", values: [...shown, ""], negated: true }
          : { key, op: "eq", values: others },
      others: others.length,
      total: 0,
    });
  }
  return bars;
}

/**
 * What a column holds, and the rows of each bar.
 * @param {ReadonlyArray<any>} rows
 * @param {FilterableHeader} header
 * @returns {{ data: ColumnProfileData; members: any[][] }}
 */
export function profileColumn(rows, header) {
  const { key } = header;
  const getValue = header.getValue ?? ((row) => resolvePath(row, key));
  /** @type {Map<string | number | boolean, number>} */
  const counts = new Map();
  let missing = 0;
  let numbers = true;
  let days = true;
  let single = true;
  for (const row of rows) {
    const cells = cellsOf(getValue(row));
    if (cells.length > 1) single = false;
    const values = new Set(
      cells.map((cell) => {
        if (typeof cell === "number" && Number.isNaN(cell)) return "";
        if (cell instanceof Date) numbers = false;
        return toFilterValue(cell);
      }),
    );
    for (const value of values) {
      if (value === "") {
        missing += 1;
        continue;
      }
      if (typeof value !== "number") numbers = false;
      if (typeof value !== "string" || !isDay(dayOf(value))) days = false;
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }

  const distinct = counts.size;
  /** @type {ColumnProfileData} */
  const data = {
    type: "text",
    total: rows.length,
    missing,
    distinct,
    bars: [],
  };
  if (distinct === 0) return { data, members: [] };

  if (numbers) {
    const values = /** @type {number[]} */ ([...counts.keys()]);
    const min = values.reduce((a, b) => Math.min(a, b));
    const max = values.reduce((a, b) => Math.max(a, b));
    data.type = "number";
    data.extent = [min, max];
    data.bars = numberBars(key, values, min, max);
  } else if (days) {
    const values = [...counts.keys()].map((value) => dayOf(String(value)));
    const min = values.reduce((a, b) => (a < b ? a : b));
    const max = values.reduce((a, b) => (a > b ? a : b));
    data.type = "date";
    data.extent = [min, max];
    data.bars = dateBars(key, min, max);
  } else if (
    !single ||
    distinct <= MAX_VALUES ||
    distinct < rows.length - missing
  ) {
    data.bars = valueBars(key, counts);
  }
  if (missing > 0 && data.bars.length > 0) {
    data.bars.push({ filter: { key, op: "eq", values: [""] }, total: 0 });
  }

  const members = data.bars.map((bar) =>
    rows.filter(rowTest(bar.filter, [header])),
  );
  data.bars.forEach((bar, i) => {
    bar.total = members[i].length;
  });
  return { data, members };
}

/**
 * How many rows of each bar the filters of the other columns leave.
 * @param {ReadonlyArray<any>} rows
 * @param {ReadonlyArray<ReadonlyArray<any>>} members
 * @param {string} key
 * @param {ReadonlyArray<DataTableFilter>} filters
 * @param {ReadonlyArray<FilterableHeader>} headers
 * @returns {number[]}
 */
export function countLeft(rows, members, key, filters, headers) {
  const tests = filters
    .filter((filter) => filter.key !== key && isFilterActive(filter))
    .map((filter) => rowTest(filter, headers));
  if (tests.length === 0) return members.map((rows) => rows.length);
  const left = new Set(rows.filter((row) => tests.every((test) => test(row))));
  return members.map((rows) => rows.filter((row) => left.has(row)).length);
}

/**
 * Whether two filters ask for the same. A value from a URL is text.
 * @param {DataTableFilter} a
 * @param {DataTableFilter} b
 */
export const isSameFilter = (a, b) =>
  a.op === b.op &&
  Boolean(a.negated) === Boolean(b.negated) &&
  a.values.length === b.values.length &&
  a.values.every((value, i) => String(value) === String(b.values[i]));
