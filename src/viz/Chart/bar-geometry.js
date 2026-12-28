// @ts-check
// Rectangle geometry for the `Bars` mark, kept out of the component so a
// test can count how often it runs.

import { datumAt, yScaleOf } from "./model.js";

/** @typedef {import("./bar-geometry.d.ts").BarRect} BarRect */
/** @typedef {import("./bar-geometry.d.ts").BarOptions} BarOptions */

/**
 * One rectangle per visible datum. Bars grow from the zero line, clamped to
 * the plot, so a negative value hangs below it, or to its left in a
 * horizontal chart.
 *
 * - `"grouped"`: series sit side by side inside the slot.
 * - `"stacked"`: series pile up, positives above zero and negatives below.
 * - `"normalized"`: each slot's positive values are scaled to sum to 1.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @param {import("./model.js").ChartScales} scales
 * @param {BarOptions} [options]
 * @returns {BarRect[]}
 */
export function buildBars(groups, scales, options = {}) {
  const { mode = "grouped", padding = 0.2, maxBarWidth = 48 } = options;
  const step = scales.step;
  const visible = groups.filter((group) => !group.hidden);
  if (!step || visible.length === 0) return [];

  const slot = step * (1 - padding);
  const stacked = mode !== "grouped";
  const lanes = stacked ? 1 : visible.length;
  const lane = slot / lanes;
  // A tenth of each lane separates grouped bars; stacked ones share a lane.
  const width = Math.max(1, Math.min(maxBarWidth, lane * (stacked ? 1 : 0.9)));

  /** @type {Map<number, number>} */
  const totals = new Map();
  if (mode === "normalized") {
    for (const group of visible) {
      for (let j = 0; j < group.xs.length; j++) {
        const value = group.ys[j];
        if (!(value > 0)) continue;
        totals.set(group.xs[j], (totals.get(group.xs[j]) ?? 0) + value);
      }
    }
  }

  /** @type {Map<number, number>} */
  const above = new Map();
  /** @type {Map<number, number>} */
  const below = new Map();
  /** @type {Map<string, BarRect>} */
  const outermost = new Map();
  /** @type {BarRect[]} */
  const rects = [];

  visible.forEach((group, laneIndex) => {
    for (let j = 0; j < group.xs.length; j++) {
      const index = group.xs[j];
      let value = group.ys[j];
      if (!Number.isFinite(index) || !Number.isFinite(value)) continue;

      let from = 0;
      if (mode === "normalized") {
        const total = totals.get(index) ?? 0;
        value = value > 0 && total > 0 ? value / total : 0;
      }
      if (stacked) {
        const pile = value < 0 ? below : above;
        from = pile.get(index) ?? 0;
        pile.set(index, from + value);
      }

      // A stack lives on the first axis. Side by side, each series may
      // have its own.
      const scale = stacked ? scales.y : yScaleOf(scales, group);
      const y0 = from === 0 ? scale.start : scale.map(from);
      const y1 = scale.map(from + value);
      // A log axis has no place for zero or less.
      if (!Number.isFinite(y1)) continue;
      const center = scales.x.map(index);
      const left = stacked
        ? center - width / 2
        : center - slot / 2 + lane * laneIndex + (lane - width) / 2;

      // `left` and `width` run along the x scale, the rest along the y
      // scale. A horizontal chart swaps which pixel axis each one drives.
      const start = Math.min(y0, y1);
      const length = Math.abs(y1 - y0);
      /** @type {BarRect} */
      const rect = {
        key: `${group.key}:${group.keys[j]}`,
        series: group.key,
        index: j,
        slot: index,
        x: scales.horizontal ? start : left,
        y: scales.horizontal ? left : start,
        width: scales.horizontal ? length : width,
        height: scales.horizontal ? width : length,
        color: group.color,
        value: group.ys[j],
        datum: datumAt(group, j),
        end: scales.horizontal
          ? y1 < y0
            ? "left"
            : "right"
          : y1 > y0
            ? "bottom"
            : "top",
      };
      rects.push(rect);
      if (stacked && length > 0) {
        const pile = `${index}:${rect.end}`;
        const inner = outermost.get(pile);
        if (inner) inner.end = undefined;
        outermost.set(pile, rect);
      }
    }
  });
  return rects;
}

/**
 * The largest positive and negative pile across slots, which a stacked mark
 * asks the chart to keep inside the y domain.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @returns {[number, number]}
 */
export function stackedExtent(groups) {
  /** @type {Map<number, number>} */
  const above = new Map();
  /** @type {Map<number, number>} */
  const below = new Map();
  for (const group of groups) {
    if (group.hidden) continue;
    for (let j = 0; j < group.xs.length; j++) {
      const value = group.ys[j];
      if (!Number.isFinite(value)) continue;
      const pile = value < 0 ? below : above;
      pile.set(group.xs[j], (pile.get(group.xs[j]) ?? 0) + value);
    }
  }
  let min = 0;
  let max = 0;
  for (const value of below.values()) min = Math.min(min, value);
  for (const value of above.values()) max = Math.max(max, value);
  return [min, max];
}
