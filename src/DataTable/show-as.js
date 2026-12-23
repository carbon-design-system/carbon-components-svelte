// @ts-check
import { resolvePath } from "./data-table-utils.js";

/**
 * @typedef {"value" | "share" | "rank" | "running" | "change"} ShowAsMode
 */

/**
 * @typedef {object} ShowAsColumn
 * @property {string} key - Column key; supports nested paths like "cost.december"
 * @property {string} [previous] - Key of the column that "change" compares with
 */

/**
 * @param {Record<string, unknown>} row
 * @param {string | undefined} key
 * @returns {number | undefined}
 */
function numberAt(row, key) {
  if (key === undefined) return undefined;
  const value = resolvePath(row, key);
  return typeof value === "number" && !Number.isNaN(value) ? value : undefined;
}

/** @param {ReadonlyArray<number>} values */
const sum = (values) => values.reduce((total, value) => total + value, 0);

/**
 * @param {number} now
 * @param {number | undefined} before
 * @returns {number | null} `null` without an earlier value to compare with
 */
function changeFrom(now, before) {
  if (before === undefined || (before === 0 && now !== 0)) return null;
  return before === 0 ? 0 : (now - before) / Math.abs(before);
}

/**
 * Works out a number column as a share of its total, a rank, a running total
 * or a change from another column. The rows keep their own values.
 *
 * - "share" is a fraction of the total of `allRows`: 0.25 is 25%.
 * - "rank" is 1 for the largest number in `allRows`. Equal numbers share one.
 * - "running" is the sum up to the row, in the order of `rows`.
 * - "change" is a fraction of the number in `column.previous`.
 * @template {{ id: any }} Row
 * @param {ReadonlyArray<Row>} rows - The rows on screen, in their order
 * @param {ShowAsColumn} column - The number column
 * @param {ShowAsMode} mode - What to show
 * @param {ReadonlyArray<Row>} [allRows] - Every row, so that a search doesn't change a share or a rank. Defaults to `rows`
 * @returns {{ shown: Map<Row["id"], number | null>, total: number | null | undefined }} The number of each row by its `id`, and of the total row. A row without a value isn't in `shown`, and `null` is a change without an earlier value. `total` is `undefined` where there is none, as for a rank.
 * @example
 * const { shown, total } = showAs(rows, { key: "december" }, "share");
 * shown.get(row.id); // 0.301
 */
export function showAs(rows, column, mode, allRows = rows) {
  /** @type {Map<Row["id"], number | null>} */
  const shown = new Map();
  /** @type {Array<[Row, number]>} */
  const filled = [];
  for (const row of rows) {
    const value = numberAt(row, column.key);
    if (value !== undefined) filled.push([row, value]);
  }
  const values = filled.map(([, value]) => value);
  if (values.length === 0) return { shown, total: undefined };

  if (mode === "change") {
    if (column.previous === undefined) return { shown, total: undefined };
    // Rows with one of the two numbers would make the total show what is
    // missing, not what changed.
    let now = 0;
    let before = 0;
    let pairs = 0;
    for (const [row, value] of filled) {
      const previous = numberAt(row, column.previous);
      shown.set(row.id, changeFrom(value, previous));
      if (previous === undefined) continue;
      now += value;
      before += previous;
      pairs += 1;
    }
    return { shown, total: pairs > 0 ? changeFrom(now, before) : undefined };
  }

  if (mode === "running") {
    let running = 0;
    for (const [row, value] of filled) {
      running += value;
      shown.set(row.id, running);
    }
    return { shown, total: running };
  }

  if (mode === "value") {
    for (const [row, value] of filled) shown.set(row.id, value);
    return { shown, total: sum(values) };
  }

  const all = [];
  for (const row of allRows) {
    const value = numberAt(row, column.key);
    if (value !== undefined) all.push(value);
  }

  if (mode === "rank") {
    all.sort((a, b) => b - a);
    /** @type {Map<number, number>} */
    const ranks = new Map();
    for (const [index, value] of all.entries()) {
      if (!ranks.has(value)) ranks.set(value, index + 1);
    }
    for (const [row, value] of filled) {
      const rank = ranks.get(value);
      if (rank !== undefined) shown.set(row.id, rank);
    }
    return { shown, total: undefined };
  }

  const whole = sum(all);
  if (whole === 0) return { shown, total: undefined };
  for (const [row, value] of filled) shown.set(row.id, value / whole);
  return { shown, total: sum(values) / whole };
}
