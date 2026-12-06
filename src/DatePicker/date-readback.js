// @ts-check
// Reads back a typed date whose day and month a reader could swap.
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
import { localeDirection } from "../utils/locale-direction.js";
import { noop } from "../utils/noop.js";
import { compareDays, getCalendarLocale, parseDate } from "./calendar-dates.js";

/** @typedef {import("./calendar-dates.js").CalendarLocale} CalendarLocale */

const DAY_TOKENS = new Set(["d", "j", "J"]);
const MONTH_TOKENS = new Set(["m", "n"]);

/**
 * Whether `format` writes both the day and the month as numbers, so
 * "04/11" could be either. A spelled month (`M`, `F`) settles it, and so
 * does a leading year: no one reads `Y-m-d` (ISO 8601) day first.
 *
 * @param {string} format
 */
export function hasNumericDayAndMonth(format) {
  let day = false;
  let month = false;
  for (let i = 0; i < format.length; i++) {
    const token = format[i];
    if (token === "\\") {
      i++;
    } else if (token === "M" || token === "F") {
      return false;
    } else if ((token === "Y" || token === "y") && !day && !month) {
      return false;
    } else if (DAY_TOKENS.has(token)) {
      day = true;
    } else if (MONTH_TOKENS.has(token)) {
      month = true;
    }
  }
  return day && month;
}

/**
 * `date` with its day and month swapped, or `undefined` when no swap
 * gives another date: the day is over 12, or equals the month.
 *
 * @param {Date} date
 * @returns {Date | undefined}
 */
export function swapDayAndMonth(date) {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  if (day > 12 || day === month) return undefined;
  const swapped = new Date(date.getTime());
  swapped.setMonth(day - 1, month);
  return swapped;
}

/**
 * `date` in words, in `locale`'s long date style and the Gregorian
 * calendar the grid uses: "April 11, 2026", "11. April 2026". A locale
 * object writes its month name in English order, as the calendar header
 * does.
 *
 * @param {Date} date
 * @param {unknown} locale
 */
export function formatDateInWords(date, locale) {
  if (typeof locale === "string" && locale !== "default") {
    try {
      return getDateTimeFormatter(locale, {
        dateStyle: "long",
        calendar: "gregory",
      }).format(date);
    } catch {
      // An invalid tag falls through to the locale's month names.
    }
  }
  const { months } = getCalendarLocale(locale);
  return `${months.longhand[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * The direction to lay the read-back text out in: the locale's own, or
 * the text's for a locale object.
 *
 * @param {unknown} locale
 * @returns {"ltr" | "rtl" | undefined}
 */
export function readBackDirection(locale) {
  if (typeof locale !== "string" || locale === "default") return undefined;
  try {
    return localeDirection(locale);
  } catch {
    return undefined;
  }
}

/**
 * Builds the check for one picker. It returns the text to show for an
 * input whose `committed` text is the date the user `typed`, when that
 * date reads differently with its day and month swapped and the swapped
 * date could also be picked. Otherwise it returns `""`. Parse errors are
 * silent: a draft is not an error.
 *
 * @param {{
 *   dateFormat: string;
 *   locale: unknown;
 *   parseDate?: (text: string, format: string) => Date | undefined;
 *   text: (date: Date, locale: any) => string;
 *   isEnabled?: (date: Date) => boolean;
 * }} options
 * @returns {(typed: string, committed: string) => string}
 */
export function createReadBack({
  dateFormat,
  locale,
  parseDate: parse,
  text,
  isEnabled,
}) {
  /** @type {import("./calendar-dates.js").ParseContext | undefined} */
  let context;
  return function readBack(typed, committed) {
    context ??= {
      l10n: getCalendarLocale(locale),
      dateFormat,
      parseDate: parse,
      onError: noop,
    };
    const date = parseDate(committed, context, dateFormat, true);
    if (!date) return "";
    const typedDate = parseDate(typed, context, dateFormat, true);
    if (!typedDate || compareDays(typedDate, date) !== 0) return "";
    const swapped = swapDayAndMonth(date);
    if (!swapped || (isEnabled && !isEnabled(swapped))) return "";
    return text(date, locale);
  };
}
