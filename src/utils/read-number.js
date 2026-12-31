// @ts-check
import { normalizeDigits } from "./numeric-format.js";

/** The bidi marks Arabic and Hebrew formats put around a number. */
const RE_BIDI = /[\u061c\u200e\u200f]/g;
const RE_SPACE = /\s/g;
/** Fullwidth forms, as in "￥48，200". */
const RE_FULLWIDTH = /[\uff00-\uffef]/g;
const RE_MINUS = /[−–]/g;
/** What only ever separates groups. */
const RE_GROUP_ONLY = /(\d)[\s'’٬⹁]+(?=\d)/g;
/** More than digits, signs and separators, which would take from a number. */
const RE_WORD = /[^\d\s.,'’+\-−()]/;
/** A word that stands inside the number. */
const RE_SPLIT = /\d~+\d/;
const RE_PLACE = /~/g;
/** A negative number: "(5)", "-5" or "5-". */
const RE_NEGATIVE = /^(?:\((.*)\)|-(.*)|(.*)-)$/;
const RE_NUMBER = /^\+?((?:\d[\d.,']*)?(?:٫\d*)?|[.,]\d+)$/;
const RE_DIGIT = /\d/;
const RE_NOT_DIGIT = /\D/g;
const RE_NOT_ZERO = /[^0]/;
/** One mark that can separate a group or the decimals. */
const RE_EITHER = /^[1-9]\d{0,2}([.,])\d{3}$/;
/** Groups of three, or of two before the last as in India, with one mark. */
const RE_WHOLE = /^(?:\d*|\d{1,3}([.,'])(?:\d{2,3}\1)*\d{3})$/;

/** @param {string} text */
const normalize = (text) =>
  text
    .replace(RE_BIDI, "")
    .replace(RE_FULLWIDTH, (char) => char.normalize("NFKC"));

/**
 * @param {string} text
 * @param {import("./read-number.d.ts").NumberMarks} marks
 * @returns {number | null}
 */
export function readNumber(text, { words, group, decimal, digits, percent }) {
  let rest = normalizeDigits(normalize(text))
    .replace(RE_MINUS, "-")
    .replace(RE_GROUP_ONLY, "$1'")
    .replace(RE_SPACE, "");
  const found = words
    .map((word) => normalize(word).replace(RE_SPACE, ""))
    .filter((word) => RE_WORD.test(word))
    .sort((a, b) => b.length - a.length);
  // Once each, or "5 mm" would be 5 meters.
  for (const word of new Set(found)) rest = rest.replace(word, "~");
  if (RE_SPLIT.test(rest)) return null;
  rest = rest.replace(RE_PLACE, "");

  const negative = RE_NEGATIVE.exec(rest);
  if (negative) rest = negative[1] ?? negative[2] ?? negative[3];
  const number = RE_NUMBER.exec(rest)?.[1];
  if (!(number && RE_DIGIT.test(number))) return null;

  const at = decimalIndex(number, group);
  const whole = number.slice(0, at);
  const fraction = number.slice(at + 1);
  if (!RE_WHOLE.test(whole) || fraction.includes("'")) return null;
  if (digits !== undefined && fraction) {
    const excess = fraction.slice(digits);
    if (RE_NOT_ZERO.test(excess)) return null;
    // "48.200" euros in English are most likely 48,200 from a German page.
    if (RE_EITHER.test(number) && (excess || number[at] !== decimal))
      return null;
  }
  const value = Number(
    `${whole.replace(RE_NOT_DIGIT, "") || 0}.${fraction || 0}${percent ? "e-2" : ""}`,
  );
  return negative && value !== 0 ? -value : value;
}

/**
 * Where the decimal mark stands, or the length without one.
 *
 * @param {string} number
 * @param {string} group
 */
function decimalIndex(number, group) {
  const arabic = number.indexOf("٫");
  if (arabic !== -1) return arabic;
  if (RE_EITHER.exec(number)?.[1] === group) return number.length;
  const last = Math.max(number.lastIndexOf("."), number.lastIndexOf(","));
  // A mark that repeats separates groups.
  return last === -1 || number.indexOf(number[last]) !== last
    ? number.length
    : last;
}
