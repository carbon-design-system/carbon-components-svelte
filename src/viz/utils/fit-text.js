// @ts-check
// What a block has room for: a name whole, or cut after a few letters, and a
// number whole or not at all.
import { fitLabel, labelWidth } from "../Chart/label-layout.js";

/** Digits are wider than the average letter. */
const DIGIT = 7.5;

/** Between a name and the number after it. */
const GAP = 12;

/** Fewer letters than this say nothing. */
const LEAST = 3;

/**
 * @param {string} name
 * @param {string} value
 * @param {number} width The room for text, in pixels.
 * @param {boolean} [stacked] The value stands below the name.
 * @param {(text: string) => number} [widthOf] Estimated without it.
 * @returns {{ name: string; value: string }} Empty for what doesn't fit.
 */
export function fitText(name, value, width, stacked, widthOf) {
  const cut = fitLabel(name, width, widthOf);
  const isWhole = cut === name;
  // The ellipsis is the last character.
  if (!isWhole && cut.length - 1 < LEAST) return { name: "", value: "" };
  const number = widthOf ? widthOf(value) : labelWidth(value, DIGIT);
  const room = stacked ? width : width - (widthOf ?? labelWidth)(name) - GAP;
  const hasValue = value !== "" && number <= room && (stacked || isWhole);
  return { name: cut, value: hasValue ? value : "" };
}

/**
 * Leaves out names that are cut to the same letters, as "Cen…" twice doesn't
 * say which is which.
 * @template {{ name: string; value: string }} T
 * @param {ReadonlyArray<T>} texts
 * @param {ReadonlyArray<string>} names The whole names.
 * @returns {ReadonlyArray<T>}
 */
export function dropRepeats(texts, names) {
  /** @type {Map<string, number>} */
  const seen = new Map();
  const isCut = (/** @type {T} */ { name }, /** @type {number} */ i) =>
    name !== "" && name !== names[i];
  for (const [i, text] of texts.entries())
    if (isCut(text, i)) seen.set(text.name, (seen.get(text.name) ?? 0) + 1);
  return texts.map((text, i) =>
    isCut(text, i) && (seen.get(text.name) ?? 0) > 1
      ? { ...text, name: "", value: "" }
      : text,
  );
}
