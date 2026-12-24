// @ts-check
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
import { getCalendarLocale } from "./calendar-dates.js";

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
