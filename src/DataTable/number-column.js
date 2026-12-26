// @ts-check
import { getNumberFormatter } from "../utils/intl-formatter-cache.js";

const MISSING = "–";

/**
 * The inline edge a column's values stand at.
 *
 * @param {{ kind?: string; columnAlign?: string } | undefined} header
 * @param {"ltr" | "rtl"} direction
 * @returns {"start" | "end"}
 */
export function columnEdge(header, direction) {
  if (header?.kind === "number") return direction === "rtl" ? "start" : "end";
  return header?.columnAlign === "end" ? "end" : "start";
}

/**
 * The text of a value in a `kind: "number"` column. Formatted text, such as
 * `"14,968"`, stays as it is.
 *
 * @param {unknown} value
 * @param {Intl.NumberFormatOptions} [format]
 * @param {string} [locale]
 * @returns {string}
 */
export function formatNumberValue(value, format, locale) {
  if (value === undefined || value === null) return MISSING;
  if (typeof value !== "number" && typeof value !== "bigint") {
    return String(value);
  }
  // By default es, it and pl write 14.968 but 6548, so thousands don't line up.
  const formatter = getNumberFormatter(locale, {
    useGrouping: /** @type {any} */ ("always"),
    ...format,
  });
  const text = formatter.format(value);
  if (!text.includes("-")) return text;
  // The minus sign is as wide as the plus; the hyphen is narrower.
  return formatter
    .formatToParts(value)
    .map((part) =>
      part.type === "minusSign" ? part.value.replace("-", "−") : part.value,
    )
    .join("");
}

/**
 * The text of a filter's or a total's value in a column, which has no row.
 *
 * @param {any} header
 * @param {unknown} value
 * @param {string} [locale]
 * @returns {any}
 */
export function displayColumnValue(header, value, locale) {
  if (header?.display) return header.display(value);
  if (header?.kind === "number") {
    return formatNumberValue(value, header.format, locale);
  }
  return value;
}

/** Arabic (٠) and Persian (۰) digits, which most fonts draw in uneven widths. */
const UNEVEN_DIGIT = /[٠-٩۰-۹]/;

/**
 * Whether `tabular-nums` leaves the digits of a text uneven.
 *
 * @param {unknown} text
 * @returns {text is string}
 */
export function hasUnevenDigits(text) {
  return typeof text === "string" && UNEVEN_DIGIT.test(text);
}

// Bidi treats Arabic digits as Arabic numbers, and Persian ones as European:
// those take a percent sign, and after a left-to-right mark a sign, along.
const NUMBER_RUN =
  /(?:[٠-٩]+(?:[٬٫.,:/][٠-٩]+)*|(?:\u200e[-−+]\u200e?)?[۰-۹]+(?:[٬٫.,:/][۰-۹]+)*[٪%‰]?)/g;

/**
 * @typedef {Object} DigitRun
 * @property {number} at - Where it starts in the text.
 * @property {string} text
 * @property {Array<{ at: number; text: string; isDigit: boolean }> | null} signs - The signs of a number, which read from left to right in any direction. `null` for the signs, spaces and currencies around numbers.
 */

/**
 * Split a number's text into its runs of digits and what is around them.
 *
 * @param {string} text
 * @returns {DigitRun[]}
 */
export function digitRuns(text) {
  /** @type {DigitRun[]} */
  const runs = [];
  let end = 0;
  for (const { 0: run, index } of text.matchAll(NUMBER_RUN)) {
    if (index > end) {
      runs.push({ at: end, text: text.slice(end, index), signs: null });
    }
    const signs = [...run].map((sign, at) => ({
      at,
      text: sign,
      isDigit: UNEVEN_DIGIT.test(sign),
    }));
    runs.push({ at: index, text: run, signs });
    end = index + run.length;
  }
  if (end < text.length) {
    runs.push({ at: end, text: text.slice(end), signs: null });
  }
  return runs;
}
