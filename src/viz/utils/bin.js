// @ts-check
// Histogram binning.
import { quantile, sortedFinite } from "./quantiles.js";
import { niceDomain, tickStep } from "./ticks.js";

/** @typedef {import("./bin.d.ts").Bin} Bin */
/** @typedef {import("./bin.d.ts").BinOptions} BinOptions */

/**
 * How many bins to aim for between `lo` and `hi`.
 *
 * @param {NonNullable<BinOptions["bins"]>} bins
 * @param {ReadonlyArray<number>} values
 * @param {number} lo
 * @param {number} hi
 * @returns {number}
 */
function targetCount(bins, values, lo, hi) {
  if (typeof bins === "number") {
    return Math.min(Math.max(1, Math.floor(bins)), 1000);
  }
  const sturges = Math.ceil(Math.log2(values.length)) + 1;
  if (bins !== "freedman-diaconis") return sturges;
  const sorted = sortedFinite(values);
  const iqr = quantile(sorted, 0.75) - quantile(sorted, 0.25);
  const width = (2 * iqr) / Math.cbrt(values.length);
  return Math.min(width > 0 ? Math.ceil((hi - lo) / width) : sturges, 1000);
}

/**
 * The edges of bins as wide as each other on a log axis. Nice ones split each
 * decade alike, or take whole decades, so the powers of ten are edges.
 *
 * @param {number} lo
 * @param {number} hi
 * @param {number} count
 * @param {boolean} nice
 * @returns {number[]}
 */
function logEdges(lo, hi, count, nice) {
  const from = Math.log10(lo);
  const decades = Math.log10(hi) - from;
  if (!nice) {
    return Array.from({ length: count + 1 }, (_, i) =>
      i === 0 ? lo : i === count ? hi : 10 ** (from + (decades * i) / count),
    );
  }
  const split = Math.max(1, Math.round(count / decades));
  const step = Math.max(1, Math.round(decades / count));
  // Guard against 1000 reading as 10^2.9999999999999996.
  const first = Math.floor((from * split) / step + 1e-9);
  const last = Math.ceil(((from + decades) * split) / step - 1e-9);
  return Array.from(
    { length: last - first + 1 },
    (_, i) => 10 ** (((first + i) * step) / split),
  );
}

/**
 * @param {ReadonlyArray<number>} values Above zero.
 * @param {number} lo
 * @param {number} hi
 * @param {Required<Pick<BinOptions, "bins" | "nice">>} options
 * @returns {Bin[]}
 */
function logBins(values, lo, hi, { bins, nice }) {
  const places = values.map((value) => Math.log10(value));
  const count = targetCount(bins, places, Math.log10(lo), Math.log10(hi));
  const edges = logEdges(lo, hi, count, nice);
  const out = edges.slice(1).map((x1, i) => ({ x0: edges[i], x1, count: 0 }));
  const last = out.length - 1;
  const start = Math.log10(edges[0]);
  const width = (Math.log10(edges[last + 1]) - start) / out.length;
  values.forEach((value, i) => {
    if (value < edges[0] || value > edges[last + 1]) return;
    let at = Math.min(
      last,
      Math.max(0, Math.floor((places[i] - start) / width)),
    );
    // The logarithm of an edge can fall a digit to either side of it.
    if (at < last && value >= edges[at + 1]) at++;
    else if (value < edges[at]) at--;
    out[at].count += 1;
  });
  return out;
}

/**
 * Count finite `values` into equal-width bins. Every bin is half-open
 * `[x0, x1)` except the last, which also includes its upper edge. Values
 * outside an explicit `domain` are dropped. A single distinct value yields
 * one bin. On a log scale only values above zero count, when there are any.
 *
 * @param {ReadonlyArray<number | null | undefined>} values
 * @param {BinOptions} [options]
 * @returns {Bin[]}
 */
export function bin(values, options = {}) {
  const { bins = "sturges", domain, nice = true, scale = "linear" } = options;
  // One pass for the finite values and their extent. Sorting a million
  // values costs far more than binning them, so only the rule that needs
  // quartiles pays for it.
  /** @type {number[]} */
  const finite = [];
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    finite.push(value);
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const n = finite.length;
  if (n === 0) return [];
  const log = scale === "log" && max > 0;
  if (log && min <= 0) {
    return bin(
      finite.filter((value) => value > 0),
      options,
    );
  }

  let lo = domain ? Math.min(domain[0], domain[1]) : min;
  let hi = domain ? Math.max(domain[0], domain[1]) : max;
  if (lo === hi) {
    const count = finite.filter((value) => value === lo).length;
    return [{ x0: lo, x1: hi, count }];
  }

  if (log && hi > 0) {
    // A range from zero starts at the lowest value instead.
    const low = lo > 0 ? lo : Math.min(min, hi / 10);
    return logBins(finite, low, hi, { bins, nice });
  }

  let count = targetCount(bins, finite, lo, hi);
  let width = (hi - lo) / count;
  if (nice) {
    [lo, hi] = niceDomain(lo, hi, count);
    const step = tickStep(lo, hi, count);
    if (step > 0) {
      width = step;
      count = Math.max(1, Math.round((hi - lo) / step));
    }
  }

  /** @type {Bin[]} */
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    // Derive edges by index so they do not drift.
    out[i] = {
      x0: lo + i * width,
      x1: i === count - 1 ? hi : lo + (i + 1) * width,
      count: 0,
    };
  }
  for (let i = 0; i < n; i++) {
    const value = finite[i];
    if (value < lo || value > hi) continue;
    const index = Math.min(count - 1, Math.floor((value - lo) / width));
    out[index].count += 1;
  }
  return out;
}
