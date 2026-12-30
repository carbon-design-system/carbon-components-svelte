// @ts-check
// How the names of categories share a horizontal axis: on one line, on two,
// or turned. A name is never left out, since nobody can guess it. A date or
// a number may be, as the ones beside it tell it.

import { GLYPH_WIDTH } from "./model.js";

const GAP = 8;
const LINE = 14;
/** Under this many pixels per category, turned names touch. */
const TURNED_ROOM = 15;
/** The longest a turned name gets before it is cut. */
const TURNED_MAX = 112;
const SLOPE = Math.SQRT1_2;
const ORDINAL = /^\S{1,3}$|\d/;

/** @param {string} text */
const widthOf = (text) => text.length * GLYPH_WIDTH;

/** A word, or a part of one with its hyphen. */
const PART = /[^\s-]*-+|[^\s-]+/g;

/**
 * Two lines that both fit, split at a space or after a hyphen, or `null`.
 * @param {string} name
 * @param {number} room
 * @returns {string[] | null}
 */
export function twoLines(name, room) {
  if (widthOf(name) <= room) return [name];
  const words = name.match(PART) ?? [];
  /** @type {string[] | null} */
  let best = null;
  let bestWidth = room;
  for (let i = 1; i < words.length; i++) {
    const join = (/** @type {string[]} */ part) =>
      part.reduce((a, b) => (a.endsWith("-") ? a + b : `${a} ${b}`));
    const lines = [join(words.slice(0, i)), join(words.slice(i))];
    const wide = Math.max(widthOf(lines[0]), widthOf(lines[1]));
    if (wide <= bestWidth) {
      best = lines;
      bestWidth = wide;
    }
  }
  return best;
}

/**
 * @param {ReadonlyArray<string>} names
 * @param {number} slot Pixels per category.
 * @param {number} [first] The middle of the first category, from the left edge.
 * @returns {{ mode: "line" | "wrap" | "turn" | "thin"; lines: string[][]; space: number }}
 *   `space` is the room needed beyond one line of labels.
 */
export function layoutNames(names, slot, first = TURNED_MAX) {
  const room = slot - GAP;
  const plain = names.map((name) => [name]);
  if (names.every((name) => widthOf(name) <= room))
    return { mode: "line", lines: plain, space: 0 };
  if (names.every((name) => ORDINAL.test(name)) || slot < TURNED_ROOM)
    return { mode: "thin", lines: plain, space: 0 };
  const wrapped = names.map((name) => twoLines(name, room));
  if (wrapped.every((lines) => lines !== null))
    return {
      mode: "wrap",
      lines: /** @type {string[][]} */ (wrapped),
      space: LINE,
    };
  const most = Math.floor(TURNED_MAX / GLYPH_WIDTH);
  const cut = names.map((name, i) => {
    // A turned name runs to the left, and the first ones have less room.
    const fits = Math.floor((first + i * slot + 4) / SLOPE / GLYPH_WIDTH);
    const chars = Math.max(6, Math.min(most, fits));
    return name.length <= chars
      ? name
      : `${name.slice(0, chars - 1).trimEnd()}…`;
  });
  const longest = Math.max(...cut.map(widthOf));
  return {
    mode: "turn",
    lines: cut.map((name) => [name]),
    space: Math.ceil(longest * SLOPE) - 6,
  };
}
