// @ts-check
// Reads a date as people type it, for text that isn't in the field's format.
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
import {
  compareDays,
  exactDate,
  fullYear,
  getCalendarLocale,
} from "./calendar-dates.js";

/** @typedef {import("./calendar-dates.js").CalendarLocale} CalendarLocale */
/** @typedef {import("./typed-date.js").TypedDateContext} TypedDateContext */
/** @typedef {[year: string | undefined, month: string, day: string]} Reading */
/** @typedef {{ months: Array<Set<string>>; weekdays: Set<string>; fillers: Set<string> }} Vocabulary */

const MARKS = /[\p{M}\p{Cf}]/gu;
const DOTLESS_I = /ı/g;
const ARABIC_DIGIT = /[\u0660-\u0669\u06f0-\u06f9]/g;
const WORD = /\p{L}+/gu;
const WORD_OR_NUMBER = /\p{L}+|\d+/gu;
const LAST_LETTERS = /\p{L}+$/u;
const NUMBER = /^\d/;
const ESCAPED = /\\./g;
const DAY_TOKEN = /[djJ]/;
const MONTH_TOKEN = /[mnMF]/;
const YEAR_TOKEN = /[Yy]/;
const DATE_CHARS = /^[\p{L}\d\s.,،/()'’׳‐-—-]+$/u;
const ORDINAL = /(\d)(?:st|nd|rd|th|er|s?te|de|[eoa])(?!\p{L})/gu;
const ISO = /^(\d{4})-(\d\d?)-(\d\d?)(?:[t ]\d\d:.*)?$/;
const EIGHT_DIGITS = /^\d{8}$/;
const EIGHT_DIGITS_YEAR = /^(?:19|20)/;
/** "2026年12月24日(木)", and the same in Korean. */
const EAST_ASIAN = new RegExp(
  "^(?:(\\d{4}|\\d\\d)(?:年|년)\\s*)?(\\d\\d?)(?:月|월)\\s*(\\d\\d?)(?:日|일)?\\s*\\(?\\p{L}{0,9}\\)?$".normalize(
    "NFKD",
  ),
  "u",
);

/** February 29 can be 8 years away, around 2100. */
const LEAP_YEARS = 8;
const MIN_PREFIX = 3;

/**
 * `text` without case, accents and direction marks, and with Latin digits.
 *
 * @param {string} text
 */
export function plain(text) {
  return text
    .normalize("NFKD")
    .replace(MARKS, "")
    .replace(ARABIC_DIGIT, (digit) => String(digit.charCodeAt(0) & 15))
    .toLowerCase()
    .replace(DOTLESS_I, "i");
}

/** @param {string} text */
const wordsOf = (text) => plain(text).match(WORD) ?? [];

/** @type {WeakMap<CalendarLocale, Vocabulary>} */
const vocabularies = new WeakMap();

/**
 * The words of a date in a language: the names on their own, and as a full
 * date writes them ("24 декабря", "24 de diciembre de 2026").
 *
 * @param {unknown} locale
 * @param {CalendarLocale} l10n
 * @returns {Vocabulary}
 */
function vocabularyOf(locale, l10n) {
  const cached = vocabularies.get(l10n);
  if (cached) return cached;
  const { months, weekdays } = l10n;
  const vocabulary = {
    months: months.longhand.map(
      (name, i) => new Set(wordsOf(`${name} ${months.shorthand[i]}`)),
    ),
    weekdays: new Set(
      wordsOf([...weekdays.longhand, ...weekdays.shorthand].join(" ")),
    ),
    fillers: new Set(["of", "the"]),
  };
  vocabularies.set(l10n, vocabulary);
  if (typeof locale !== "string" || locale === "default") return vocabulary;
  try {
    for (const dateStyle of /** @type {const} */ (["full", "medium"])) {
      const formatter = getDateTimeFormatter(locale, {
        dateStyle,
        calendar: "gregory",
      });
      vocabulary.months.forEach((names, i) => {
        let before = "";
        for (const { type, value } of formatter.formatToParts(
          new Date(2001, i, 1),
        )) {
          if (type === "month") {
            // Hebrew writes "in" as the first letter of the month.
            const prefix = LAST_LETTERS.exec(before)?.[0] ?? "";
            for (const word of wordsOf(`${value} ${prefix}${value}`)) {
              names.add(word);
            }
          } else if (type === "literal") {
            for (const word of wordsOf(value)) vocabulary.fillers.add(word);
          }
          before = value;
        }
      });
    }
  } catch {
    // A tag that `Intl` rejects has the names of `l10n` only.
  }
  return vocabulary;
}

/**
 * The month that `word` names, from three letters on if only one fits.
 * `-1` for a word in the name of every month, and `undefined` for others.
 *
 * @param {string} word
 * @param {Vocabulary} vocabulary
 */
function monthOf(word, { months }) {
  /** @param {(names: Set<string>) => boolean} fits */
  const find = (fits) => months.flatMap((names, i) => (fits(names) ? [i] : []));
  const exact = find((names) => names.has(word));
  if (exact.length > 0) return exact.length === 1 ? exact[0] : -1;
  if (word.length < MIN_PREFIX) return undefined;
  const starts = find((names) =>
    [...names].some((name) => name.startsWith(word)),
  );
  return starts.length === 1 ? starts[0] : undefined;
}

/** @param {string} word @param {Vocabulary} vocabulary */
const isWeekday = (word, { weekdays }) =>
  weekdays.has(word) ||
  (word.length >= MIN_PREFIX &&
    [...weekdays].some((name) => name.startsWith(word)));

/**
 * The month that a date names, from 1, or `""` when its words name none.
 * `undefined` when a word has no place in a date.
 *
 * @param {string[]} words
 * @param {Vocabulary[]} vocabularies The field's language goes first.
 */
function namedMonth(words, vocabularies) {
  /** @type {Array<{ month: number; weekday: boolean }>} */
  const named = [];
  for (const word of words) {
    if (vocabularies.some(({ fillers }) => fillers.has(word))) continue;
    const month = vocabularies
      .map((vocabulary) => monthOf(word, vocabulary))
      .find((found) => found !== undefined);
    const weekday = vocabularies.some((names) => isWeekday(word, names));
    if (month === undefined && !weekday) return undefined;
    if (month !== undefined && month >= 0) named.push({ month, weekday });
  }
  // In French, "mar" is a Tuesday beside a month, and else a month.
  const months =
    named.length > 1 ? named.filter(({ weekday }) => !weekday) : named;
  if (months.length > 1 || (named.length > 0 && months.length === 0)) {
    return undefined;
  }
  return months.length === 0 ? "" : String(months[0].month + 1);
}

/**
 * The order of the parts in `format`.
 *
 * @param {string} format
 */
function orderOf(format) {
  const tokens = format.replace(ESCAPED, "");
  const day = tokens.search(DAY_TOKEN);
  const month = tokens.search(MONTH_TOKEN);
  const year = tokens.search(YEAR_TOKEN);
  return {
    hasDay: day >= 0 && month >= 0,
    dayFirst: day < month,
    yearFirst: year >= 0 && year < day && year < month,
  };
}

/**
 * @param {string | undefined} year
 * @param {string[]} numbers
 * @param {boolean} dayFirst
 */
function bothOrders(year, [first, second], dayFirst) {
  /** @type {Reading[]} */
  const readings = [
    [year, first, second],
    [year, second, first],
  ];
  return dayFirst ? readings.reverse() : readings;
}

/**
 * What the text can mean, the likely one first. `swaps` when the second one
 * has the day and the month the other way around.
 *
 * @param {string} text
 * @param {TypedDateContext} context
 * @returns {{ readings: Reading[]; swaps?: boolean } | undefined}
 */
function readingsOf(text, { format, locale, l10n, needsFullYear }) {
  const { dayFirst, yearFirst } = orderOf(format);
  const settled = ISO.exec(text) ?? EAST_ASIAN.exec(text);
  if (settled) return { readings: [[settled[1], settled[2], settled[3]]] };

  if (EIGHT_DIGITS.test(text)) {
    const yearLast = bothOrders(
      text.slice(4),
      [text.slice(0, 2), text.slice(2, 4)],
      dayFirst,
    );
    /** @type {Reading} */
    const iso = [text.slice(0, 4), text.slice(4, 6), text.slice(6)];
    const readings = yearFirst ? [iso, ...yearLast] : [...yearLast, iso];
    return {
      readings: readings.filter(([year]) =>
        EIGHT_DIGITS_YEAR.test(String(year)),
      ),
      swaps: !yearFirst,
    };
  }

  if (!DATE_CHARS.test(text)) return undefined;
  const parts = text.replace(ORDINAL, "$1").match(WORD_OR_NUMBER) ?? [];
  const numbers = parts.filter((part) => NUMBER.test(part));
  const month = namedMonth(
    parts.filter((part) => !NUMBER.test(part)),
    [
      vocabularyOf(locale, l10n),
      vocabularyOf(undefined, getCalendarLocale("en")),
    ],
  );
  if (month === undefined) return undefined;

  const dayParts = month === "" ? 2 : 1;
  /** @type {string | undefined} */
  let year;
  let yearLeads = false;
  if (numbers.length === dayParts + 1) {
    let at = numbers.findIndex((number) => number.length === 4);
    if (at < 0) at = yearFirst ? 0 : dayParts;
    if (at !== 0 && at !== dayParts) return undefined;
    yearLeads = at === 0;
    [year] = numbers.splice(at, 1);
    if (year.length !== 4 && (needsFullYear || year.length !== 2)) {
      return undefined;
    }
  }
  if (
    numbers.length !== dayParts ||
    numbers.some((number) => number.length > 2)
  ) {
    return undefined;
  }
  if (month !== "") return { readings: [[year, month, numbers[0]]] };
  return {
    // No one writes the day after a leading year.
    readings: bothOrders(year, numbers, dayFirst && !yearLeads),
    swaps: !yearLeads,
  };
}

/**
 * The next such day from today or from the start of the range, else the last
 * one before today, within the limits.
 *
 * @param {number} month
 * @param {number} day
 * @param {TypedDateContext} context
 */
function dayWithoutYear(month, day, { today, after, min, max }) {
  /** @param {Date} from @param {1 | -1} step @param {(date: Date) => boolean} fits */
  const find = (from, step, fits) => {
    for (let i = 0; i <= LEAP_YEARS; i++) {
      const date = exactDate(from.getFullYear() + i * step, month, day);
      if (date && compareDays(date, from) * step >= 0 && fits(date)) {
        return date;
      }
    }
    return undefined;
  };
  const from = after ?? today;
  return (
    find(
      min && compareDays(min, from) > 0 ? min : from,
      1,
      (date) => !max || compareDays(date, max) <= 0,
    ) ??
    (after
      ? undefined
      : find(
          max && compareDays(max, today) < 0 ? max : today,
          -1,
          (date) => !min || compareDays(date, min) >= 0,
        )) ??
    find(from, 1, () => true)
  );
}

/**
 * Reads a date in other ways than the field's format: numbers with any
 * separators, names of months, ISO with a time, and no year.
 *
 * @param {string} typed
 * @param {TypedDateContext} context
 * @returns {import("./typed-date.js").TypedDate | undefined}
 */
export function readTypedDate(typed, context) {
  if (!orderOf(context.format).hasDay) return undefined;
  const found = readingsOf(plain(typed).trim(), context);
  if (!found) return undefined;
  let isDate = false;
  const dates = found.readings.map(([year, month, day]) => {
    const m = Number(month);
    const d = Number(day);
    if (m < 1 || m > 12 || d < 1 || d > 31) return undefined;
    isDate = true;
    return year === undefined
      ? dayWithoutYear(m - 1, d, context)
      : exactDate(fullYear(year, context.today), m - 1, d);
  });
  const date = dates.find(Boolean);
  if (!date) return isDate ? { missing: true } : undefined;
  const [first, second] = dates;
  const other =
    found.swaps && first && second && compareDays(first, second) !== 0
      ? second
      : undefined;
  return { date, other };
}
