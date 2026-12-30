// @ts-check
// What a circle has room for: its name, and the value below a whole name.
import { fitText } from "../utils/fit-text.js";

export const LINE_HEIGHT = 16;

/** Half the height of the letters, and the room beside them. */
const HALF = 5;
const PADDING = 2.5;

/**
 * The width of a circle at a distance from its middle.
 * @param {number} r
 * @param {number} off
 */
function widthAt(r, off) {
  return off < r ? 2 * Math.sqrt(r * r - off * off) - 2 * PADDING : 0;
}

/**
 * @param {string} name
 * @param {string} value
 * @param {number} r
 * @param {(text: string) => number} [widthOf]
 * @returns {{ name: string; value: string }} Empty for what doesn't fit.
 */
export function circleText(name, value, r, widthOf) {
  const room = widthAt(r, LINE_HEIGHT / 2 + HALF);
  const both = fitText(name, value, room, true, widthOf);
  if (both.name === name && both.value) return both;
  return fitText(name, "", widthAt(r, HALF), false, widthOf);
}
