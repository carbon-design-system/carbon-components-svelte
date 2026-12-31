// @ts-check
// Reads a date back in words, so a reader sees which day the digits mean.
import {
  getDateTimeFormatter,
  getRelativeTimeFormatter,
} from "../utils/intl-formatter-cache.js";
import { localeDirection } from "../utils/locale-direction.js";
import {
  compareDays,
  formatDate,
  getCalendarLocale,
  parseTypedDate,
} from "./calendar-dates.js";

/** @typedef {import("./calendar-dates.js").CalendarLocale} CalendarLocale */

const DAY_TOKENS = new Set(["d", "j", "J"]);
const MONTH_TOKENS = new Set(["m", "n"]);

const DAY_MS = 86_400_000;
/** The average lengths in the Gregorian calendar. */
const DAYS_IN_MONTH = 30.436875;
const DAYS_IN_YEAR = 365.2425;

/** @type {Record<string, { comma: string; stop: string }>} */
const PUNCTUATION = {
  ar: { comma: "، ", stop: ". " },
  fa: { comma: "، ", stop: ". " },
  ur: { comma: "، ", stop: "۔ " },
  ja: { comma: "、", stop: "。" },
  zh: { comma: "，", stop: "。" },
};
const ENDS_SENTENCE = /[.!?。؟۔]\s*$/u;

/** @param {unknown} locale */
function punctuation(locale) {
  const language = typeof locale === "string" ? locale.split("-")[0] : "";
  return PUNCTUATION[language] ?? { comma: ", ", stop: ". " };
}

/**
 * The tag to give `Intl`, or `undefined` for a locale object or a tag it
 * rejects.
 *
 * @param {unknown} locale
 */
function intlTag(locale) {
  if (locale == null || locale === "default") return "en";
  if (typeof locale !== "string") return undefined;
  try {
    getDateTimeFormatter(locale);
    return locale;
  } catch {
    return undefined;
  }
}

/**
 * Whether `format` names a day, and not only a month or a year.
 *
 * @param {string} format
 */
export function hasDay(format) {
  for (let i = 0; i < format.length; i++) {
    if (format[i] === "\\") i++;
    else if (DAY_TOKENS.has(format[i])) return true;
  }
  return false;
}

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
  const swapped = new Date(date);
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
 * How far `date` is from `today`, counted from midnight to midnight: days up
 * to 30, then months, then years. "next month" and "next year" would name a
 * place on the calendar that a rounded count can miss, so only days get words.
 *
 * @param {Date} date
 * @param {string} tag
 * @param {Date} today
 */
function formatDistance(date, tag, today) {
  /** @param {Date} day */
  const dayNumber = (day) =>
    Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / DAY_MS;
  const days = dayNumber(date) - dayNumber(today);
  if (Math.abs(days) <= 30) {
    return getRelativeTimeFormatter(tag, { numeric: "auto" }).format(
      days,
      "day",
    );
  }
  const months = Math.round(days / DAYS_IN_MONTH);
  const inYears = Math.abs(months) >= 12;
  return getRelativeTimeFormatter(tag, { numeric: "always" }).format(
    inYears ? Math.round(days / DAYS_IN_YEAR) : months,
    inYears ? "year" : "month",
  );
}

/**
 * The weekday of `date` and how far away it is: "Monday, in 12 days". A
 * locale object has no words for the distance, so it gives the weekday only.
 *
 * @param {Date} date
 * @param {unknown} locale
 * @param {Date} [today]
 */
export function formatWeekdayAndDistance(date, locale, today = new Date()) {
  const tag = intlTag(locale);
  if (!tag) return getCalendarLocale(locale).weekdays.longhand[date.getDay()];
  const weekday = getDateTimeFormatter(tag, { weekday: "long" }).format(date);
  return `${weekday}${punctuation(tag).comma}${formatDistance(date, tag, today)}`;
}

/**
 * `date` with a short month name, which leaves one reading: "Nov 4, 2027".
 *
 * @param {Date} date
 * @param {unknown} locale
 */
function formatOtherDate(date, locale) {
  const tag = intlTag(locale);
  if (tag) {
    return getDateTimeFormatter(tag, {
      year: "numeric",
      month: "short",
      day: "numeric",
      calendar: "gregory",
    }).format(date);
  }
  const { months } = getCalendarLocale(locale);
  return `${months.shorthand[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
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
 * The other reading as a question around its date, which is the part to
 * press. All of the question is, when `otherText` leaves the date out.
 *
 * @param {Date} date
 * @param {{ locale: unknown; dateFormat: string; text: string; otherText: (date: string) => string }} options
 * @returns {import("./date-readback.js").OtherReading}
 */
function describeOther(date, { locale, dateFormat, text, otherText }) {
  const words = formatOtherDate(date, locale);
  const question = otherText(words);
  const at = question.indexOf(words);
  return {
    value: formatDate(date, dateFormat, getCalendarLocale(locale)),
    question,
    before: `${ENDS_SENTENCE.test(text) ? " " : punctuation(locale).stop}${at < 0 ? "" : question.slice(0, at)}`,
    label: at < 0 ? question : words,
    after: at < 0 ? "" : question.slice(at + words.length),
  };
}

/**
 * Builds the read-back of one picker. It takes the text the user last
 * `typed` in an input and the text it `committed`.
 *
 * With `always`, each date gets a text. When the `typed` text gives another
 * date with its day and month swapped, and that date could also be picked,
 * `other` offers it. Without `always`, only such a
 * date gets a text, and no offer. A text that isn't a date is silent: a
 * draft is not an error.
 *
 * @param {import("./date-readback.js").ReadBackOptions} options
 * @returns {import("./date-readback.js").ReadBack}
 */
export function createReadBack({
  dateFormat,
  locale,
  parseDate: parse,
  readTyped,
  always,
  swappable,
  text: format,
  otherText,
  isEnabled,
}) {
  /** @param {string} text */
  const read = (text) =>
    parseTypedDate(
      text,
      { l10n: getCalendarLocale(locale), parseDate: parse },
      dateFormat,
    );

  /** @param {string} typed @returns {import("./typed-date.js").TypedDate} */
  function readInFormat(typed) {
    const date = read(typed);
    return {
      date,
      other: date && swappable ? swapDayAndMonth(date) : undefined,
    };
  }

  /** @param {string} typed @param {Date} date @param {HTMLInputElement} input */
  function otherReading(typed, date, input) {
    if (typed === "") return undefined;
    const { date: typedDate, other } =
      readTyped?.(typed, input) ?? readInFormat(typed);
    if (!typedDate || compareDays(typedDate, date) !== 0) return undefined;
    return other && (!isEnabled || isEnabled(other)) ? other : undefined;
  }

  return {
    replacesHelper: always,
    read(typed, committed, input) {
      const date = committed === "" ? undefined : read(committed);
      if (!date) return null;
      const swapped = otherReading(typed, date, input);
      if (!always && !swapped) return null;
      const text = format(date, locale);
      if (!always || !swapped || !text) return { text };
      const options = { locale, dateFormat, text, otherText };
      return { text, other: describeOther(swapped, options) };
    },
  };
}
