// @ts-check
// Math for the brush, kept out of the components so it can be tested without
// a pointer.
import { clampWindow } from "./zoom-geometry.js";

/** The narrowest range on a continuous axis, as a share of the whole. */
const LEAST = 0.01;

/**
 * Where a range starts and ends, in pixels along the x scale. On a band scale
 * it takes the whole slot of its first and last category.
 *
 * @param {readonly [number, number]} range
 * @param {import("./model.d.ts").ChartScales} scales
 * @returns {[number, number]}
 */
export function brushEdges(range, scales) {
  const half = (scales.step ?? 0) / 2;
  const from = scales.x.map(range[0]);
  const to = scales.x.map(range[1]);
  return [Math.min(from, to) - half, Math.max(from, to) + half];
}

/**
 * The value under a pixel for one end of the range. The handle of a band
 * scale stands at the edge of a slot, so the slot inside is meant.
 *
 * @param {number} at
 * @param {"start" | "end"} kind
 * @param {import("./model.d.ts").ChartScales} scales
 * @returns {number}
 */
export function edgeValue(at, kind, scales) {
  const half = (scales.step ?? 0) / 2;
  return scales.x.invert(kind === "start" ? at + half : at - half);
}

/**
 * The first x with data at least `by` away, or the end of the axis.
 *
 * @param {ReadonlyArray<{ hidden?: boolean; xs: ReadonlyArray<number> }>} groups
 * @param {number} from
 * @param {number} by - Negative to go back
 * @param {readonly [number, number]} full
 * @returns {number}
 */
export function nextStop(groups, from, by, full) {
  const sign = Math.sign(by);
  let stop = sign > 0 ? full[1] : full[0];
  for (const { hidden, xs } of groups) {
    if (hidden) continue;
    for (const x of xs) {
      if ((x - from - by) * sign >= 0 && (stop - x) * sign > 0) stop = x;
    }
  }
  return stop;
}

/**
 * Keep a range inside the axis. Moving one end past the other pushes it along.
 *
 * @param {readonly [number, number]} range
 * @param {"start" | "end" | "both"} moving
 * @param {readonly [number, number]} full
 * @param {boolean} band
 * @returns {[number, number]}
 */
export function clampBrush([start, end], moving, full, band) {
  const least = band ? 0 : LEAST * (full[1] - full[0]);
  return clampWindow(start, end, full, least, moving);
}
