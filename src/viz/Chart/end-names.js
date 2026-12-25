// @ts-check
// Names of series at the end of their lines, in place of a legend.

import { spreadLabels } from "../utils/spread-labels.js";
import { labelWidth } from "./label-layout.js";

export const NAME_HEIGHT = 14;
export const NAME_GAP = 4;
/** The space every chart leaves at its right edge. */
const EDGE = 16;
/** More names than this are easier to find in a legend. */
const MOST = 4;
/** With a highlight only one name has to be found. */
const MOST_HIGHLIGHTED = 8;
/** The part of the chart that names may take from the plot. */
const PART = 0.3;

/**
 * The room names need beside the plot.
 * @param {ReadonlyArray<string | number>} keys
 */
export function namesRoom(keys) {
  if (keys.length === 0) return 0;
  const widest = Math.max(...keys.map((key) => labelWidth(String(key))));
  return Math.max(0, Math.ceil(widest + NAME_GAP - EDGE));
}

/**
 * Whether `"auto"` puts names at the ends rather than in the legend.
 * @param {ReadonlyArray<string | number>} keys
 * @param {number} width The chart's width.
 * @param {boolean} highlighted
 */
export function prefersNames(keys, width, highlighted) {
  return (
    keys.length > 1 &&
    keys.length <= (highlighted ? MOST_HIGHLIGHTED : MOST) &&
    namesRoom(keys) + EDGE <= width * PART
  );
}

/**
 * The names `"auto"` puts at the ends: all of them, or only the highlighted
 * ones when the rest have no room, or none.
 * @template {string | number} K
 * @param {ReadonlyArray<K>} keys
 * @param {number} width The chart's width.
 * @param {ReadonlyArray<string | number>} highlight
 * @returns {ReadonlyArray<K>}
 */
export function namesThatFit(keys, width, highlight) {
  if (prefersNames(keys, width, highlight.length > 0)) return keys;
  const strong = keys.filter((key) => highlight.includes(key));
  const fits = strong.length > 0 && strong.length <= MOST;
  return fits && namesRoom(strong) + EDGE <= width * PART ? strong : [];
}

/**
 * A place for every name, in the order of the ends, none on another.
 * @template {{ key: string | number; x: number; y: number }} E
 * @param {ReadonlyArray<E>} ends
 * @param {{ y0: number; y1: number }} plot
 */
export function placeNames(ends, plot) {
  const ys = spreadLabels(
    ends.map((end) => end.y),
    NAME_HEIGHT + 1,
    plot.y0 + 2,
    plot.y1 - 2,
  );
  return ends.map((end, i) => {
    const text = String(end.key);
    return {
      ...end,
      key: `end:${end.key}`,
      text,
      x: end.x + NAME_GAP,
      y: ys[i] - NAME_HEIGHT / 2,
      width: labelWidth(text),
      height: NAME_HEIGHT,
    };
  });
}
