// @ts-check
import {
  exactDate,
  getCalendarLocale,
  parseTypedDate,
} from "../DatePicker/calendar-dates.js";
import { readTypedDate } from "../DatePicker/typed-date.js";
import {
  formatTime,
  parseTime,
  toMinutes,
  toValue,
} from "../TimePicker/time-text.js";
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";

/** @typedef {import("./date-time.js").DateTime} DateTime */

export const DAY = 1440;

const MINUTE_MS = 60_000;
const VALUE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
// `DatePicker` reads the day of such a text and drops the rest.
const ISO_WITH_TIME = /^\d{4}-\d\d?-\d\d?[T\s]\s*\d/i;
const SECONDS = /(\d:\d{2}):\d{2}(?:\.\d+)?/;
const LETTER = /\p{L}/u;
const NOT_A_SEPARATOR = /[^./-]/g;
const BREAK = /[T\s,]+/g;
const LAST_WORD = /[\s,]+\p{L}+\.?$/u;
const BARE_LONG_NUMBER = /^\d{3,}$/;

/** @param {number} n */
const pad = (n) => String(n).padStart(2, "0");

/** @param {Date} date A day on the clock of this computer. */
export function toDay(date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** @param {string} day */
export function toDate(day) {
  const match = ISO_DAY.exec(day);
  return match
    ? exactDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : undefined;
}

/**
 * A text with a time zone is none of this field's: as a time on the clock it
 * would be hours off.
 * @param {string | null | undefined} value
 * @returns {DateTime | undefined}
 */
export function readValue(value) {
  const match = VALUE.exec(value ?? "");
  if (!match) return undefined;
  const day = `${match[1]}-${match[2]}-${match[3]}`;
  const minutes = toMinutes(match[4]);
  if (minutes === undefined || !toDate(day)) return undefined;
  return { day, minutes, stamp: toStamp(day, minutes) };
}

/**
 * Minutes on a clock that never changes, so a day always has as many.
 * @param {string} day
 * @param {number} minutes
 */
export function toStamp(day, minutes) {
  return Date.parse(`${day}T00:00Z`) / MINUTE_MS + minutes;
}

/** @param {number} stamp */
export function fromStamp(stamp) {
  return {
    day: new Date(stamp * MINUTE_MS).toISOString().slice(0, 10),
    time: toValue(stamp),
  };
}

/**
 * @param {string} day
 * @param {number} count
 */
export function addDays(day, count) {
  return fromStamp(toStamp(day, count * DAY)).day;
}

/**
 * The locale with the digits a date is typed in.
 * @param {string} locale
 */
export function withLatinDigits(locale) {
  return getDateTimeFormatter(locale).resolvedOptions().numberingSystem ===
    "latn"
    ? locale
    : new Intl.Locale(locale, { numberingSystem: "latn" }).toString();
}

/**
 * The order of the day, month and year in the locale, in the tokens of
 * `DatePicker`. Always with separators and two digits, so each date is as wide.
 * @param {string} locale
 */
export function dateFormatOf(locale) {
  const parts = getDateTimeFormatter(locale, {
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(2026, 11, 24));
  let format = "";
  for (const [i, { type, value }] of parts.entries()) {
    if (type === "day") format += "d";
    else if (type === "month") format += "m";
    else if (type === "year") format += "Y";
    else if (format && i < parts.length - 1) {
      format += value.replace(NOT_A_SEPARATOR, "") || "/";
    } else if (format && !LETTER.test(value)) {
      format += value.replace(NOT_A_SEPARATOR, "");
    }
  }
  return format;
}

/** @param {string} format */
export function placeholderOf(format) {
  return format.replace("d", "dd").replace("m", "mm").replace("Y", "yyyy");
}

/**
 * @param {string} day
 * @param {string} format
 */
export function formatDay(day, format) {
  const [year, month, date] = day.split("-");
  return day
    ? format.replace("d", date).replace("m", month).replace("Y", year)
    : "";
}

/**
 * The day in the text of the date field, "" for a text that isn't one.
 * @param {unknown} text
 * @param {string} format
 * @param {string} locale
 */
export function dayOfText(text, format, locale) {
  if (typeof text !== "string" || text === "") return "";
  const context = { l10n: getCalendarLocale(locale), parseDate: undefined };
  const date = parseTypedDate(text, context, format);
  return date ? toDay(date) : "";
}

/**
 * @param {string} text
 * @param {{ format: string; locale: string; after?: string }} context
 */
export function readDate(text, { format, locale, after }) {
  if (ISO_WITH_TIME.test(text.trim())) return {};
  const l10n = getCalendarLocale(locale);
  const date = parseTypedDate(text, { l10n, parseDate: undefined }, format);
  if (date) return { date };
  return (
    readTypedDate(text, {
      format,
      locale,
      l10n,
      today: new Date(),
      min: after ? toDate(after) : undefined,
    }) ?? {}
  );
}

/**
 * A date with a time after it. Nothing for a date alone, which the date field
 * reads itself, and for a text with a time zone.
 * @param {string} typed
 * @param {{ format: string; locale: string; after?: string }} context
 * @returns {{ day: string; time: string } | undefined}
 */
export function readDateTime(typed, context) {
  const text = typed.trim();
  const value = readValue(text);
  if (value) return { day: value.day, time: toValue(value.minutes) };
  if (readDate(text, context).date) return undefined;
  for (const { 0: gap, index } of [...text.matchAll(BREAK)].reverse()) {
    const rest = text.slice(index + gap.length).replace(SECONDS, "$1");
    if (BARE_LONG_NUMBER.test(rest)) continue;
    const minutes = parseTime(rest, context.locale);
    if (minutes === undefined) continue;
    const before = text.slice(0, index);
    // "December 12, 2026 at 11:00 PM"
    const { date } =
      [before, before.replace(LAST_WORD, "")]
        .map((part) => readDate(part, context))
        .find((read) => read.date) ?? {};
    if (date) return { day: toDay(date), time: toValue(minutes) };
  }
  return undefined;
}

/**
 * "December 12, 11:00 PM", with the year if it isn't the one of `near`.
 * @param {DateTime} dateTime
 * @param {string} locale
 * @param {string} near A day.
 */
export function inWords({ day, minutes }, locale, near) {
  const sameYear = near.slice(0, 4) === day.slice(0, 4);
  const date = getDateTimeFormatter(locale, {
    calendar: "gregory",
    month: "long",
    day: "numeric",
    ...(!sameYear && { year: "numeric" }),
  }).format(toDate(day));
  return `${date}, ${formatTime(minutes, locale)}`;
}
