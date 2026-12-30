// @ts-check
// Floating bar geometry for the `ChartWaterfall` mark, kept out of the
// component so a test can count how often it runs.

import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
import { vizColor } from "../utils/tokens.js";

/** How far from the foot of a total its gap is, in pixels. */
const CUT_AT = 14;

/**
 * The value each row has on the axis: its own, or the running total for a
 * row named in `totals`. An opening total brings its own value.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {{ x: (row: T, index: number) => unknown; y: (row: T, index: number) => number | null | undefined; totals: ReadonlyArray<string> }} options
 * @returns {Array<number | null | undefined>}
 */
export function runningTotals(rows, { x, y, totals }) {
  const subtotal = new Set(totals.map(String));
  let running = 0;
  let opened = false;
  return rows.map((row, i) => {
    const value = y(row, i);
    const known = typeof value === "number" && Number.isFinite(value);
    if (subtotal.has(String(x(row, i)))) {
      if (!opened && known) running = value;
      opened = true;
      return running;
    }
    if (known) {
      running += value;
      opened = true;
    }
    return value;
  });
}

/**
 * The part of the axis the bars need, from the rows alone: the server writes
 * the axis before the mark has built its bars.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./waterfall-geometry.d.ts").WaterfallExtentOptions<T>} options
 * @returns {[number, number] | null}
 */
export function waterfallExtent(rows, { x, y, totals, labels, zero }) {
  const subtotal = new Set(totals.map(String));
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  let running = 0;
  runningTotals(rows, { x, y, totals }).forEach((value, i) => {
    if (typeof value !== "number" || !Number.isFinite(value)) return;
    const isTotal = subtotal.has(String(x(rows[i], i)));
    const from = isTotal ? value : running;
    running = isTotal ? value : running + value;
    low = Math.min(low, from, running);
    high = Math.max(high, from, running);
  });
  if (low > high) return null;
  return withRoom(
    zero ? [Math.min(0, low), Math.max(0, high)] : [low, high],
    labels,
    zero,
  );
}

/**
 * A value above the highest bar or below the lowest needs a line of room,
 * and a cut total some length on both sides of its gap.
 *
 * @param {[number, number] | null} extent
 * @param {"none" | "auto"} labels
 * @param {boolean} zero
 * @returns {[number, number] | null}
 */
export function withRoom(extent, labels, zero) {
  if (!extent) return null;
  const [low, high] = extent;
  const span = high - low || Math.abs(high);
  const room = labels === "none" ? 0 : span * 0.08;
  const foot = span * 0.35;
  if (!zero && low > 0) return [Math.max(0, low - foot), high + room];
  if (!zero && high < 0) return [low - room, Math.min(0, high + foot)];
  return [low < 0 ? low - room : low, high > 0 ? high + room : high];
}

/**
 * The color of each bar by whether its direction is good, and gray for a
 * total and for a step beside the highlighted ones.
 *
 * @param {ReadonlyArray<import("./waterfall-geometry.d.ts").WaterfallBar>} bars
 * @param {ReadonlyArray<string>} categories
 * @param {{ positive: "up" | "down"; highlight?: ReadonlyArray<string | number> }} options
 * @returns {Map<string, string | undefined>}
 */
export function stepColors(bars, categories, { positive, highlight }) {
  const context = contextColors(categories, highlight);
  const kinds = {
    increase: vizColor(positive === "up" ? "success" : "error"),
    decrease: vizColor(positive === "up" ? "error" : "success"),
    total: vizColor("neutral"),
  };
  return new Map(
    bars.map(({ key, slot, kind }) => [
      key,
      context[categories[slot]] === CONTEXT_COLOR ? CONTEXT_COLOR : kinds[kind],
    ]),
  );
}

/**
 * A value with a minus sign, as long as the plus of a rise. `Intl` writes a
 * hyphen.
 *
 * @param {number} value
 * @param {(value: number) => string} format
 * @param {{ signed?: boolean }} [options]
 */
export function writeStep(value, format, { signed = false } = {}) {
  const plus = signed && value > 0 ? "+" : "";
  return `${value < 0 ? "\u2212" : plus}${format(Math.abs(value))}`;
}

/**
 * Walk the first visible series as a running total. Each bar floats from
 * the total before it to the total after it. A slot named in `totals` is a
 * subtotal: its bar rises from zero to the running total, and its own value
 * is ignored. A connector joins each bar's end to the next bar's start.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @param {import("./model.js").ChartScales} scales
 * @param {import("./waterfall-geometry.d.ts").WaterfallOptions} [options]
 * @returns {import("./waterfall-geometry.d.ts").Waterfall}
 */
export function buildWaterfall(groups, scales, options = {}) {
  const { totals = [], padding = 0.3, maxBarWidth = 64, zero = true } = options;
  const group = groups.find((entry) => !entry.hidden);
  const step = scales.step;
  if (!group || !step) return { bars: [], connectors: [], extent: null };

  const { horizontal, plot } = scales;
  const width = Math.max(1, Math.min(maxBarWidth, step * (1 - padding)));
  const [valueStart, valueEnd] = horizontal
    ? [plot.x0, plot.x1]
    : [plot.y0, plot.y1];
  const subtotal = new Set(totals.map(String));
  const foot = scales.y.map(0);
  const isCut = foot < valueStart - 0.5 || foot > valueEnd + 0.5;
  const clamp = (/** @type {number} */ value) =>
    Math.min(valueEnd, Math.max(valueStart, scales.y.map(value)));

  /** @type {import("./waterfall-geometry.d.ts").WaterfallBar[]} */
  const bars = [];
  /** @type {import("./waterfall-geometry.d.ts").WaterfallConnector[]} */
  const connectors = [];
  let running = 0;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (let j = 0; j < group.xs.length; j++) {
    const slot = group.xs[j];
    if (!Number.isFinite(slot)) continue;
    const isTotal = subtotal.has(scales.categories[slot] ?? "");
    const value = group.ys[j];
    // Nothing to sum yet: an opening total brings its own value.
    if (isTotal && bars.length === 0 && Number.isFinite(value)) running = value;
    if (!isTotal && !Number.isFinite(value)) continue;

    const from = isTotal ? 0 : running;
    const to = isTotal ? running : running + value;
    if (!isTotal) running = to;
    low = Math.min(low, isTotal ? to : from, to);
    high = Math.max(high, isTotal ? to : from, to);

    const a = clamp(from);
    const b = clamp(to);
    const start = Math.min(a, b);
    const length = Math.max(1, Math.abs(b - a));
    const along = scales.x.map(slot) - width / 2;
    const isUp = to >= from;
    bars.push({
      key: `${group.key}:${group.keys[j]}`,
      series: group.key,
      index: j,
      slot,
      kind: isTotal ? "total" : value < 0 ? "decrease" : "increase",
      from,
      to,
      value: isTotal ? to : value,
      x: horizontal ? start : along,
      y: horizontal ? along : start,
      width: horizontal ? length : width,
      height: horizontal ? width : length,
      end: horizontal ? (isUp ? "right" : "left") : isUp ? "top" : "bottom",
      cut:
        isTotal && isCut
          ? a + Math.sign(b - a) * Math.min(CUT_AT, length / 2)
          : null,
    });

    const previous = bars[bars.length - 2];
    if (previous) {
      // From the end of the last bar to the start of this one, at the level
      // the total sat at between them, which a subtotal bar rises up to.
      const level = scales.y.map(isTotal ? to : from);
      const fromEdge = horizontal
        ? previous.y + previous.height
        : previous.x + previous.width;
      connectors.push(
        horizontal
          ? { key: `c:${j}`, x1: level, y1: fromEdge, x2: level, y2: along }
          : { key: `c:${j}`, x1: fromEdge, y1: level, x2: along, y2: level },
      );
    }
  }
  if (bars.length === 0) return { bars, connectors, extent: null };
  return {
    bars,
    connectors,
    extent: zero ? [Math.min(0, low), Math.max(0, high)] : [low, high],
  };
}
