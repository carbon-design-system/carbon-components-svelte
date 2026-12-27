// @ts-check
import { toGraphemes } from "./grapheme-count.js";

/**
 * @typedef {Object} InitialsOptions
 * @property {number} [max=2] Maximum number of initials returned.
 * @property {string} [locale] BCP 47 tag used for upper casing (for example
 *   `"tr"` maps `i` to `İ`).
 */

const WHITESPACE = /\s+/;

/**
 * The first user-perceived character of `word`.
 *
 * @param {string} word
 * @returns {string}
 */
function firstGrapheme(word) {
  // Below U+0300 nothing combines or joins (CR/LF cannot occur in a word split
  // on whitespace), so two such leading code units are two graphemes. This
  // skips the ~10 ms first-use cost of constructing an `Intl.Segmenter` for
  // names in Latin script, which is what nearly every avatar renders.
  if (
    word.charCodeAt(0) < 0x300 &&
    (word.length === 1 || word.charCodeAt(1) < 0x300)
  ) {
    return word[0];
  }

  return toGraphemes(word)[0];
}

/**
 * Derive initials from a full name: the first user-perceived character of
 * each whitespace-separated word, in order, capped at `max`, upper cased.
 *
 * @param {string | null | undefined} name
 * @param {InitialsOptions} [options]
 * @returns {string}
 */
export function getInitials(name, options = {}) {
  const { max = 2, locale } = options;
  if (!name || max <= 0) return "";

  const words = name.normalize("NFC").trim().split(WHITESPACE).filter(Boolean);

  const joined = words.slice(0, max).map(firstGrapheme).join("");

  return locale ? joined.toLocaleUpperCase(locale) : joined.toLocaleUpperCase();
}
