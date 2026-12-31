// @ts-check
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
import { getCalendarLocale } from "./calendar-dates.js";
import { formatDateInWords } from "./date-readback.js";

/**
 * @param {Date} date
 * @param {unknown} locale
 * @param {"short" | "long"} month
 */
function monthAndDay(date, locale, month) {
  if (typeof locale === "string" && locale !== "default") {
    try {
      return getDateTimeFormatter(locale, {
        month,
        day: "numeric",
        calendar: "gregory",
      }).format(date);
    } catch {
      // An invalid tag falls through to the locale's month names.
    }
  }
  const { months } = getCalendarLocale(locale);
  const names = month === "long" ? months.longhand : months.shorthand;
  return `${names[date.getMonth()]} ${date.getDate()}`;
}

/**
 * @param {Date} date
 * @param {unknown} locale
 */
export function dayInWords(date, locale) {
  return monthAndDay(date, locale, "long");
}

/**
 * Not `formatRange`, which adds both years to a range over New Year.
 *
 * @param {Date} from
 * @param {Date} to
 * @param {unknown} locale
 */
export function daysInWords(from, to, locale) {
  return `${monthAndDay(from, locale, "short")} – ${monthAndDay(to, locale, "short")}`;
}

/**
 * @param {Date} date
 * @param {unknown} type
 * @param {unknown} locale
 */
function cellInWords(date, type, locale) {
  const year = date.getFullYear();
  if (type === "year") return String(year);
  if (type === "quarter")
    return `Q${Math.floor(date.getMonth() / 3) + 1} ${year}`;
  if (typeof locale === "string" && locale !== "default") {
    try {
      return getDateTimeFormatter(locale, {
        month: "long",
        year: "numeric",
        calendar: "gregory",
      }).format(date);
    } catch {
      // An invalid tag falls through to the locale's month names.
    }
  }
  return `${getCalendarLocale(locale).months.longhand[date.getMonth()]} ${year}`;
}

const CELL_TYPES = new Set(["month", "quarter", "year"]);

/**
 * @param {Date} date
 * @param {unknown} type
 * @param {unknown} locale
 */
export function freeInWords(date, type, locale) {
  if (CELL_TYPES.has(/** @type {string} */ (type))) {
    return cellInWords(date, type, locale);
  }
  if (type !== "week") return dayInWords(date, locale);
  const end = new Date(date);
  end.setDate(end.getDate() + 6);
  return daysInWords(date, end, locale);
}

/**
 * @param {Date} date
 * @param {unknown} type
 * @param {unknown} locale
 */
export function limitInWords(date, type, locale) {
  return CELL_TYPES.has(/** @type {string} */ (type))
    ? cellInWords(date, type, locale)
    : formatDateInWords(date, locale);
}
