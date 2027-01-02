// @ts-check
// How the values of each group spread, for the charts that draw a box, a
// violin or a swarm per group.

import { groupBy, toAccessor } from "./accessor.js";
import { replaceSummary, SUMMARY_WORDS } from "./describe.js";
import { SINGLE_COLOR } from "./page-colors.js";
import { boxStats } from "./quantiles.js";

/** The statistics of a group, highest first, as a tooltip lists them. */
const STATS = /** @type {const} */ (["max", "q3", "median", "q1", "min"]);

/** The names of the statistics, so an app can translate them. */
const STAT_LABELS = {
  max: "Maximum",
  q3: "Upper quartile",
  median: "Median",
  q1: "Lower quartile",
  min: "Minimum",
  count: "Count",
};

/** @type {Pick<import("./describe.d.ts").SummaryWords, "size" | "highest" | "lowest">} */
const WORDS = {
  size: (_series, count, from, to) =>
    `${count} ${count === 1 ? "group" : "groups"}, ${from === to ? from : `${from} to ${to}`}.`,
  highest: (value, at) => `Highest median: ${value}, ${at}.`,
  lowest: (value, at) => `Lowest median: ${value}, ${at}.`,
};

/**
 * The statistics of each group, in the order the groups come up. A group
 * without a value is left out.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {{ x: import("./accessor.d.ts").Accessor<T, string | number>; y: import("./accessor.d.ts").Accessor<T, number | null | undefined> }} options
 * @returns {import("./spread.d.ts").SpreadGroup<T>[]}
 */
export function summarizeGroups(rows, { x, y }) {
  const groupOf = toAccessor(x);
  const valueOf = toAccessor(y);
  const entries = rows.map((row, i) => ({
    row,
    group: String(groupOf(row, i)),
    value: valueOf(row, i),
  }));
  const groups = [];
  for (const [key, members] of groupBy(entries, (entry) => entry.group)) {
    const values = members.map((entry) => entry.value);
    const stats = boxStats(values);
    if (stats) {
      groups.push({
        x: key,
        values,
        rows: members.map((entry) => entry.row),
        ...stats,
      });
    }
  }
  return groups;
}

/**
 * What a `Chart` needs to know about the groups: a row per statistic, and
 * the props that name and color them.
 *
 * @template T
 * @param {ReadonlyArray<import("./spread.d.ts").SpreadGroup<T>>} groups
 * @param {import("./spread.d.ts").SpreadOptions} options
 * @returns {import("./spread.d.ts").Spread<T>}
 */
export function describeSpread(groups, { statLabels, color, summary, write }) {
  const labels = { ...STAT_LABELS, ...statLabels };
  const digits = decimalsOf(groups.flatMap((group) => group.values));
  // A quartile lies between two values, with a decimal they don't have.
  const round = (/** @type {number} */ value) => Number(value.toFixed(digits));
  const rows = groups.flatMap((group) =>
    STATS.map((stat) => ({
      x: group.x,
      stat,
      value: round(group[stat]),
      rows: group.rows,
    })),
  );
  return {
    rows,
    series: (row) => labels[row.stat],
    colors: Object.fromEntries(
      STATS.map((stat) => [labels[stat], color ?? SINGLE_COLOR]),
    ),
    pointOf(group) {
      const index = groups.findIndex(({ x }) => x === group);
      return index < 0
        ? null
        : { series: labels.max, index, key: groups[index].x };
    },
    counts: new Map(groups.map((group) => [group.x, group.count])),
    countLabel: labels.count,
    summary: medianWords(
      groups.map((group) => ({ x: group.x, median: round(group.median) })),
      { write, words: summary },
    ),
  };
}

/**
 * What an event says about a group. The statistic that the keys are on is a
 * detail of the chart.
 *
 * @template T
 * @param {import("./spread.d.ts").SpreadRow<T>} row
 * @returns {import("./spread.d.ts").SpreadPick<T>}
 */
export function pickOf({ x, rows }) {
  return { group: x, rows };
}

/** Fewer values than this have no shape, only a look of one. */
const FEWEST = 5;

/** @param {ReadonlyArray<number | null | undefined>} values */
export function hasShape(values) {
  return values.filter((value) => Number.isFinite(value)).length >= FEWEST;
}

/**
 * The words of a chart that shows how groups spread: how many there are, then
 * the highest and the lowest median.
 *
 * @param {ReadonlyArray<{ x: string; median: number }>} groups
 * @param {{ write: (value: number) => string; words?: Partial<import("./describe.d.ts").SummaryWords> }} options
 * @returns {import("./describe.d.ts").ReplacedWords}
 */
export function medianWords(groups, { write, words }) {
  const say = { ...SUMMARY_WORDS, ...WORDS, ...words };
  const byMedian = [...groups].sort((a, b) => a.median - b.median);
  const low = byMedian[0];
  const high = byMedian[byMedian.length - 1];
  return replaceSummary(say, [
    low !== undefined && say.highest(write(high.median), high.x),
    low !== high && say.lowest(write(low.median), low.x),
  ]);
}

/**
 * The most decimals any value is written with. More than two only where the
 * values are so small that two say nothing.
 *
 * @param {ReadonlyArray<number | null | undefined>} values
 * @returns {number}
 */
export function decimalsOf(values) {
  let most = 0;
  let largest = 0;
  for (const value of values) {
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const [digits, exponent = "0"] = String(Math.abs(value)).split("e");
    const decimals = (digits.split(".")[1] ?? "").length - Number(exponent);
    if (decimals > most) most = decimals;
    if (Math.abs(value) > largest) largest = Math.abs(value);
  }
  const enough = largest > 0 ? 2 - Math.floor(Math.log10(largest)) : 2;
  return Math.min(most, Math.max(2, enough), 20);
}
