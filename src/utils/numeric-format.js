// @ts-check
// Number input string parsing and clamping.

import { decimalPlaces } from "./slider-value.js";

/** Period/dot characters. */
const RE_DOT = /\./g;
/** Comma and Arabic decimal separator (٫). */
const RE_COMMA = /[,٫]/g;

/**
 * Non-Western decimal digit ranges that `Intl.NumberFormat` renders for some
 * locales (e.g. "ar-EG" formats using Arabic-Indic ٠-٩), mapped to their
 * Unicode codepoint offset from the localized "0".
 */
const DIGIT_RANGES = [
  [0x0660, 0x0669], // Arabic-Indic
  [0x06f0, 0x06f9], // Extended Arabic-Indic (Persian)
  [0x0966, 0x096f], // Devanagari
  [0x09e6, 0x09ef], // Bengali
  [0xff10, 0xff19], // Fullwidth
];

/**
 * Replace non-Western digit glyphs with ASCII `0`-`9` so `Number()` can parse them.
 *
 * @param {string} raw
 * @returns {string}
 */
export function normalizeDigits(raw) {
  let result = "";
  for (const char of raw) {
    // `char` from `for...of` is always at least one code unit, so this is
    // never undefined.
    const code = /** @type {number} */ (char.codePointAt(0));
    const range = DIGIT_RANGES.find(
      ([start, end]) => code >= start && code <= end,
    );
    result += range ? String(code - range[0]) : char;
  }
  return result;
}

/**
 * Replace comma and ٫ with `.`. Use while the user is still typing, before blur.
 *
 * @param {string} raw
 * @returns {string}
 */
function replaceDecimalSeparators(raw) {
  return normalizeDigits(raw).replace(RE_COMMA, ".");
}

/**
 * Normalize on blur when both `.` and `,`/`٫` appear. The last separator is
 * decimal; strip the others as thousands grouping ("1.000,5" → "1000.5",
 * "1,000.5" → "1000.5").
 *
 * @param {string} raw
 * @returns {string}
 */
function normalizeLocale(raw) {
  const normalized = normalizeDigits(raw);
  const lastComma = Math.max(
    normalized.lastIndexOf(","),
    normalized.lastIndexOf("٫"),
  );
  const lastDot = normalized.lastIndexOf(".");

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      return normalized.replace(RE_DOT, "").replace(RE_COMMA, ".");
    }
    return normalized.replace(RE_COMMA, "");
  }

  return replaceDecimalSeparators(normalized);
}

/**
 * Parse a raw string to a number. Returns `null` for `""`, `"-"`, or NaN.
 *
 * @param {string} raw
 * @param {boolean} [useLocaleNormalize] - On blur, disambiguate thousands vs decimal separators.
 * @returns {number | null}
 */
export function parse(raw, useLocaleNormalize = false) {
  if (raw === "" || raw === "-") return null;
  const num = Number(
    useLocaleNormalize ? normalizeLocale(raw) : replaceDecimalSeparators(raw),
  );
  return Number.isNaN(num) ? null : num;
}

/** A plain number after the symbols are gone ("-5", "12.", ".5"). */
const RE_PLAIN_NUMBER = /^(-?)(\d*\.?\d*)$/;
/** Unicode minus sign ("−"), which some locales format negatives with. */
const RE_MINUS = /−/g;
/** Accounting format wraps a negative in brackets. */
const RE_BRACKETED = /^\((.*)\)$/;
/** Spaces and the bidi marks Arabic and Hebrew formats put around a number. */
const RE_INVISIBLE = /[\s\u061c\u200e\u200f]/g;
const RE_NOT_DIGIT = /\D/g;
const RE_SPACE = /\s/g;
/** Part types that hold the symbols and words around a formatted number. */
const AFFIX_TYPES = new Set([
  "currency",
  "percentSign",
  "unit",
  "literal",
  "compact",
]);
/**
 * Numbers that reach each plural form, since a long unit name changes with
 * the number ("2 килограмма", "5 килограмм"): zero, one, two, few, many,
 * other, and a fraction.
 */
const AFFIX_SAMPLES = [-1, 0, 1, 2, 3, 5, 11, 21, 100, 0.5, 12345.6];

/** @type {WeakMap<Intl.NumberFormat, string[]>} */
const affixCache = new WeakMap();

/**
 * The symbols and words a formatter puts around its numbers: currency and
 * percent signs, unit names and literals, longest first. Also the code of its
 * currency, as in "EUR 48,200.00" from a spreadsheet, and the short and long
 * names of its unit.
 *
 * @param {Intl.NumberFormat} formatter
 * @returns {string[]}
 */
export function getAffixes(formatter) {
  const cached = affixCache.get(formatter);
  if (cached) return cached;
  /** @type {Set<string>} */
  const affixes = new Set();
  const { locale, currency, unit } = formatter.resolvedOptions();
  if (currency) affixes.add(currency);
  const formatters = [formatter];
  if (unit) {
    for (const unitDisplay of /** @type {const} */ (["short", "long"]))
      formatters.push(
        new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay }),
      );
  }
  for (const each of formatters) {
    for (const sample of AFFIX_SAMPLES) {
      for (const part of each.formatToParts(sample)) {
        const text = part.value.replace(RE_INVISIBLE, "");
        if (text && AFFIX_TYPES.has(part.type)) affixes.add(text);
      }
    }
  }
  const sorted = [...affixes].sort((a, b) => b.length - a.length);
  affixCache.set(formatter, sorted);
  return sorted;
}

/**
 * Remove the symbols and words around a number. Before the separators are
 * read, since a symbol can hold one ("ج.م.").
 *
 * @param {string} text
 * @param {string[]} affixes
 * @returns {string}
 */
function removeAffixes(text, affixes) {
  let result = text.replace(RE_INVISIBLE, "");
  // Once each, or "5 mm" would be 5 meters.
  for (const affix of affixes) {
    if (affix !== "(" && affix !== ")") result = result.replace(affix, "");
  }
  return result;
}

/** More than digits, signs and separators, which would take from a number. */
const RE_WORD = /[^\d\s.,'’+\-−()]/;

/**
 * Remove the `prefix` and `suffix` of a field, which people copy along with
 * the number ("$48,200", "16 GiB").
 *
 * @param {string} raw
 * @param {string[]} own
 * @returns {string}
 */
export function removeOwnText(raw, own) {
  const text = raw.replace(RE_INVISIBLE, "");
  const found = own
    .map((each) => each.replace(RE_INVISIBLE, ""))
    .filter((each) => RE_WORD.test(each) && text.includes(each));
  return found.length > 0 ? removeAffixes(raw, found) : raw;
}

/**
 * Whether each group separator stands where the locale puts one. "0,75" and
 * "1.234,56" don't in en-US: they are numbers of another locale, and lose
 * their decimal separator when `parseLocaleValue` drops the groups.
 *
 * @param {string} raw
 * @param {Intl.NumberFormatPart[]} sample - Parts of a number with two groups
 *   and a fraction, for the separators and the size of the groups.
 * @param {string[]} [affixes] - From `getAffixes` for the same formatter.
 * @returns {boolean}
 */
export function isGroupedForLocale(raw, sample, affixes = []) {
  const separator = sample.find((part) => part.type === "group")?.value;
  const decimal = sample.find((part) => part.type === "decimal")?.value ?? ".";
  if (!separator) return true;
  let text = affixes.length > 0 ? removeAffixes(raw, affixes) : raw.trim();
  if (!separator.trim()) text = text.replace(RE_SPACE, separator);
  // One left at the end ("1,5." in de-DE) moves no digit.
  if (text.length > 1 && text.endsWith(separator))
    text = text.slice(0, -separator.length);
  if (!text.includes(separator)) return true;
  const [whole, ...fraction] = normalizeDigits(text).split(decimal);
  if (fraction.some((part) => part.includes(separator))) return false;

  const groups = whole.split(separator).map((g) => g.replace(RE_NOT_DIGIT, ""));
  const sizes = sample
    .filter((part) => part.type === "integer")
    .map((part) => part.value.length);
  // hi-IN: three digits last, two in each group before ("12,34,567").
  const last = sizes[sizes.length - 1];
  const size = sizes[sizes.length - 2];
  return (
    groups[0] !== "" &&
    groups[0].length <= size &&
    !groups[0].startsWith("0") &&
    groups
      .slice(1)
      .every((g, i) => g.length === (i === groups.length - 2 ? last : size))
  );
}

/**
 * Parse a display string with explicit group and decimal separators. Returns
 * `null` for `""`, `"-"`, or NaN.
 *
 * For the `currency`, `percent` and `unit` styles, the symbols and words in
 * `affixes` are removed wherever they occur, and a percent is read as a ratio
 * ("26%" is 0.26), so the text `Intl.NumberFormat` displays reads back as its
 * value. Any other text left beside the number makes the input invalid.
 *
 * @param {string} raw
 * @param {string} groupSeparator - Thousands separator (may be empty).
 * @param {string} decimalSeparator - Decimal separator.
 * @param {Intl.NumberFormatOptions["style"]} [style]
 * @param {string[]} [affixes] - From `getAffixes` for the same formatter.
 * @returns {number | null}
 */
export function parseLocaleValue(
  raw,
  groupSeparator,
  decimalSeparator,
  style = "decimal",
  affixes = [],
) {
  if (raw === "" || raw === "-") return null;
  let normalized = raw.replace(RE_MINUS, "-");
  if (style !== "decimal") {
    normalized = removeAffixes(normalized, affixes);
  }
  if (groupSeparator) {
    // A no-break space separates groups in fr-FR, but people type a plain one.
    normalized = groupSeparator.trim()
      ? normalized.split(groupSeparator).join("")
      : normalized.replace(RE_SPACE, "");
  }
  if (decimalSeparator !== ".") {
    normalized = normalized.replace(decimalSeparator, ".");
  }
  normalized = normalizeDigits(normalized);
  if (style === "decimal") {
    const num = Number(normalized);
    return Number.isNaN(num) ? null : num;
  }

  const bracketed = RE_BRACKETED.exec(normalized);
  const match = RE_PLAIN_NUMBER.exec(bracketed ? bracketed[1] : normalized);
  if (!match?.[2] || match[2] === ".") return null;
  const negative = match[1] === "-" || bracketed !== null;
  // `e-2` shifts the decimal point, so 12.3 is exactly 0.123.
  const num = Number(
    `${negative ? "-" : ""}${match[2]}${style === "percent" ? "e-2" : ""}`,
  );
  return Number.isNaN(num) ? null : num;
}

/**
 * First step value when the field is empty: `stepStartValue` if set, else `min`,
 * else 0.
 *
 * @param {number | undefined} stepStartValue
 * @param {number | undefined} min
 * @returns {number}
 */
export function getDefaultValue(stepStartValue, min) {
  if (stepStartValue !== undefined) return stepStartValue;
  return min === undefined ? 0 : min;
}

/**
 * Clamp `value` to `[min, max]`. Skip `min` or `max` when undefined.
 *
 * @param {number} value
 * @param {number | undefined} min
 * @param {number | undefined} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  if (max !== undefined && value > max) return max;
  if (min !== undefined && value < min) return min;
  return value;
}

/**
 * Round `value` to the decimal places in `step` (fixes 0.1 + 0.2 drift), or
 * in one of `bounds`, the numbers steps can start or stop at, if it has more.
 *
 * @param {number} value
 * @param {number} step
 * @param {...(number | undefined)} bounds
 * @returns {number}
 */
export function roundToStep(value, step, ...bounds) {
  const places = [step, ...bounds].map((n) => decimalPlaces(Number(n)));
  return Number(value.toFixed(Math.max(...places)));
}
