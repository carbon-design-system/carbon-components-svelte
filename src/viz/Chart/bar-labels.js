// @ts-check
// Where the value labels of bars go. They want room: a bar's own width
// outside, its width and height inside. The total of a stack sits past its
// end. A later label that would cover an earlier one is dropped.

import { labelWidth, placeLabels } from "./label-layout.js";

/** @typedef {import("./bar-geometry.d.ts").BarRect} BarRect */
/** @typedef {import("./bar-labels.d.ts").BarLabel} BarLabel */
/** @typedef {import("./bar-labels.d.ts").BarLabelOptions} BarLabelOptions */

const HEIGHT = 14;
const GAP = 4;

/**
 * @param {BarRect} bar
 * @param {BarLabelOptions} options
 * @returns {BarLabel | null}
 */
function besideRow(bar, { where, write, room }) {
  const text = write(bar.value, bar.series, bar.slot);
  const width = labelWidth(text);
  const tall = bar.height >= HEIGHT;
  const fits = tall && bar.width >= width + GAP * 2;
  if (where === "auto" && !tall) return null;

  const left = bar.value < 0;
  const after = bar.x + bar.width + GAP;
  const before = bar.x - GAP - width;
  // Past the baseline instead, where the axis would cut through it.
  const outer = left && before >= room.x0 ? before : after;
  const inside = where === "inside" || outer + width > room.x1;
  if (inside && !fits) return null;
  const inner = left ? bar.x + GAP : bar.x + bar.width - GAP - width;
  return {
    key: bar.key,
    text,
    anchor: "start",
    inside,
    x: inside ? inner : outer,
    y: bar.y + bar.height / 2 - HEIGHT / 2,
    width,
    height: HEIGHT,
  };
}

/**
 * @param {BarRect} bar
 * @param {BarLabelOptions} options
 * @returns {BarLabel | null}
 */
function overColumn(bar, { where, write, room }) {
  const text = write(bar.value, bar.series, bar.slot);
  const width = labelWidth(text);
  const wide = bar.width >= width + GAP * 2;
  const fits = wide && bar.height >= HEIGHT + GAP * 2;
  if (where === "auto" && !wide) return null;

  const below = bar.value < 0;
  const under = bar.y + bar.height + GAP;
  const over = bar.y - GAP - HEIGHT;
  const outer = below && under + HEIGHT <= room.y1 ? under : over;
  const inside = where === "inside" || outer < room.y0;
  if (inside && !fits) return null;
  const inner = below ? bar.y + bar.height - GAP - HEIGHT : bar.y + GAP;
  return {
    key: bar.key,
    text,
    anchor: "middle",
    inside,
    x: bar.x + bar.width / 2 - width / 2,
    y: inside ? inner : outer,
    width,
    height: HEIGHT,
  };
}

/**
 * One label per stack, with its sum.
 * @param {ReadonlyArray<BarRect>} bars
 * @param {BarLabelOptions} options
 * @returns {BarLabel[]}
 */
function stackTotals(bars, { horizontal, where, write, room }) {
  /** @type {Map<number, { sum: number; end: number; bar: BarRect }>} */
  const stacks = new Map();
  for (const bar of bars) {
    const end = horizontal ? bar.x + bar.width : bar.y;
    const stack = stacks.get(bar.slot);
    if (!stack) {
      stacks.set(bar.slot, { sum: bar.value, end, bar });
      continue;
    }
    stack.sum += bar.value;
    stack.end = horizontal
      ? Math.max(stack.end, end)
      : Math.min(stack.end, end);
  }

  /** @type {BarLabel[]} */
  const labels = [];
  for (const [slot, { sum, end, bar }] of stacks) {
    const text = write(sum, bar.series);
    const width = labelWidth(text);
    if (where === "auto" && !horizontal && width > bar.width + GAP * 2) {
      continue;
    }
    if (horizontal && end + GAP + width > room.x1) continue;
    labels.push({
      key: `total:${slot}`,
      text,
      anchor: horizontal ? "start" : "middle",
      inside: false,
      x: horizontal ? end + GAP : bar.x + bar.width / 2 - width / 2,
      y: horizontal ? bar.y + bar.height / 2 - HEIGHT / 2 : end - GAP - HEIGHT,
      width,
      height: HEIGHT,
    });
  }
  return labels;
}

/**
 * @param {ReadonlyArray<BarRect>} bars
 * @param {BarLabelOptions} options
 * @returns {BarLabel[]}
 */
export function layoutBarLabels(bars, options) {
  const { horizontal, mode, where } = options;
  const place = horizontal ? besideRow : overColumn;
  const labels =
    mode === "stacked" && where !== "inside"
      ? stackTotals(bars, options)
      : bars.flatMap((bar) => place(bar, options) ?? []);
  const kept = new Set(placeLabels(labels, { gap: 1 }).map((box) => box.key));
  return labels.filter((label) => kept.has(label.key));
}
