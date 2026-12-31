// @ts-check
// Reads "in 2 weeks", in the words that `Intl` writes in each language.
import {
  getDateTimeFormatter,
  getRelativeTimeFormatter,
} from "../utils/intl-formatter-cache.js";
import { daysInMonth } from "./calendar-dates.js";
import { plain } from "./typed-date.js";

/** @typedef {"day" | "week" | "month" | "year"} Unit */
/** @typedef {[amount: number, unit: Unit]} Shift */
/**
 * @typedef {{
 *   shifts: Map<string, Shift | undefined>;
 *   patterns: Array<{ pattern: RegExp; sign: number; unit: Unit }>;
 *   weekdays: string[][];
 * }} Vocabulary
 */

/** @type {Unit[]} */
const UNITS = ["day", "week", "month", "year"];
/** One of each plural form that a language has. */
const AMOUNTS = [1, 2, 3, 5, 11, 21, 100];
const SPACES = /\s+/g;
/** A space, unless it divides two numbers. */
const LOOSE_SPACE = /(\d?)\s+(?=(\d?))/g;
// `Intl` writes other apostrophes than a keyboard, and not the same in each
// language.
const APOSTROPHES = /['\u2018\u2019\u02bc`\u00b4]/g;
const SPECIAL = /[.*+?^${}()|[\]\\]/g;
const DIGIT = /\d/;
const END_STOP = /\.$/;
const COUNT = / \(\d\)$/;
const MIN_PREFIX = 3;

const ENGLISH_NUMBERS =
  "one two three four five six seven eight nine ten eleven twelve".split(" ");
const ENGLISH_NUMBER = new RegExp(
  `\\b(?:an?|${ENGLISH_NUMBERS.join("|")})\\b`,
  "g",
);
const END_OF_MONTH = /^(?:the )?end of (?:the )?month$/;
const NEXT = /^next /;
/** `Intl` has no English words for these, unlike "übermorgen". */
const ENGLISH_DAYS = new Map([
  ["day after tomorrow", 2],
  ["day before yesterday", -2],
]);
const THE = /^the /;
const LAST_YEAR = 9999;

/** @param {string} text */
const simple = (text) =>
  plain(text.replace(APOSTROPHES, "")).replace(SPACES, " ").trim();

/**
 * Browsers don't agree on "i morgon" and "imorgon".
 *
 * @param {string} text
 */
const joined = (text) =>
  text.replace(LOOSE_SPACE, (_, before, after) =>
    before && after ? `${before} ` : before,
  );

/** @type {Map<string, Vocabulary>} */
const vocabularies = new Map();

/** @param {string} locale @returns {Vocabulary} */
function vocabularyOf(locale) {
  const cached = vocabularies.get(locale);
  if (cached) return cached;
  const tag = new Intl.Locale(locale, {
    calendar: "gregory",
    numberingSystem: "latn",
  }).toString();
  const inWords = getRelativeTimeFormatter(tag, { numeric: "auto" });
  const inNumbers = getRelativeTimeFormatter(tag, { numeric: "always" });
  /** @type {Vocabulary} */
  const vocabulary = {
    shifts: new Map(),
    patterns: [],
    // 2000-01-02 is a Sunday.
    weekdays: Array.from({ length: 7 }, (_, i) =>
      /** @type {const} */ (["long", "short"]).map((weekday) =>
        simple(
          getDateTimeFormatter(tag, { weekday }).format(
            new Date(2000, 0, 2 + i),
          ),
        ).replace(END_STOP, ""),
      ),
    ),
  };
  /** @param {string} text @param {number} amount @param {Unit} unit */
  const addWords = (text, amount, unit) => {
    const spaced = simple(text);
    if (DIGIT.test(spaced)) return;
    const words = joined(spaced);
    const known = vocabulary.shifts.get(words);
    // Hindi has one word for tomorrow and yesterday, and newer data writes
    // "coming" before it for tomorrow. The word alone isn't read.
    const isEither =
      (vocabulary.shifts.has(words) && known?.[0] !== amount) ||
      simple(inWords.format(-amount, unit)).endsWith(` ${spaced}`);
    vocabulary.shifts.set(
      words,
      isEither ? undefined : (known ?? [amount, unit]),
    );
  };
  for (const unit of UNITS) {
    for (const amount of [-2, -1, 0, 1, 2]) {
      // "This week" names no day.
      if (amount !== 0 || unit === "day") {
        addWords(inWords.format(amount, unit), amount, unit);
      }
    }
    for (const sign of [-1, 1]) {
      for (const amount of AMOUNTS) {
        const parts = inNumbers.formatToParts(sign * amount, unit);
        // Arabic and Hebrew have words for one and two of a unit. Hebrew
        // writes the number behind them, "(2)", which no one types.
        addWords(
          inNumbers.format(sign * amount, unit).replace(COUNT, ""),
          sign * amount,
          unit,
        );
        const pattern = parts
          .map(({ type, value }) =>
            type === "literal"
              ? joined(plain(value.replace(APOSTROPHES, ""))).replace(
                  SPECIAL,
                  "\\$&",
                )
              : "(\\d{1,4})",
          )
          .join("");
        const known = vocabulary.patterns.find(
          (other) => other.pattern.source === `^${pattern}$`,
        );
        if (known) {
          if (known.sign !== sign) known.sign = 0;
        } else {
          vocabulary.patterns.push({
            pattern: new RegExp(`^${pattern}$`, "u"),
            sign,
            unit,
          });
        }
      }
    }
  }
  vocabularies.set(locale, vocabulary);
  return vocabulary;
}

/**
 * @param {Date} date
 * @param {Shift} shift
 */
function shifted(date, [amount, unit]) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  if (unit === "day") return new Date(year, month, day + amount);
  if (unit === "week") return new Date(year, month, day + amount * 7);
  const first = new Date(year, month + amount * (unit === "year" ? 12 : 1), 1);
  // A month after January 31 is the last day of February.
  first.setDate(
    Math.min(day, daysInMonth(first.getFullYear(), first.getMonth())),
  );
  return first;
}

/**
 * The weekday that `text` names, from three letters on if only one fits.
 *
 * @param {string} text
 * @param {Vocabulary} vocabulary
 */
function weekdayOf(text, { weekdays }) {
  const word = text.replace(END_STOP, "");
  const exact = weekdays.findIndex((names) => names.includes(word));
  if (exact >= 0 || word.length < MIN_PREFIX) return exact;
  const starts = weekdays.flatMap((names, i) =>
    names.some((name) => name.startsWith(word)) ? [i] : [],
  );
  return starts.length === 1 ? starts[0] : -1;
}

/**
 * @param {string} text
 * @param {Vocabulary} vocabulary
 * @param {Date} today
 */
function readWords(text, vocabulary, today) {
  const words = joined(text);
  const shift = vocabulary.shifts.get(words);
  if (shift) return shifted(today, shift);
  for (const { pattern, sign, unit } of vocabulary.patterns) {
    const amount = pattern.exec(words)?.[1];
    if (amount && sign) return shifted(today, [sign * Number(amount), unit]);
  }
  const weekday = weekdayOf(text, vocabulary);
  if (weekday < 0) return undefined;
  // On a Friday, "friday" is the next one.
  return shifted(today, [((weekday - today.getDay() + 6) % 7) + 1, "day"]);
}

/**
 * @param {string} typed
 * @param {import("./natural-date.js").ParseTextContext} context
 */
function read(typed, { today, locale, firstDayOfWeek }) {
  if (typeof locale === "string" && locale !== "default") {
    try {
      const date = readWords(typed, vocabularyOf(locale), today);
      if (date) return date;
    } catch {
      // `Intl` rejects the tag.
    }
  }
  const days = ENGLISH_DAYS.get(typed.replace(THE, ""));
  if (days) return shifted(today, [days, "day"]);
  const english = vocabularyOf("en");
  if (END_OF_MONTH.test(typed)) {
    return new Date(today.getFullYear(), today.getMonth() + 1, 0);
  }
  const date = readWords(
    typed.replace(ENGLISH_NUMBER, (word) =>
      String(ENGLISH_NUMBERS.indexOf(word) + 1 || 1),
    ),
    english,
    today,
  );
  if (date || !NEXT.test(typed)) return date;
  const weekday = weekdayOf(typed.replace(NEXT, ""), english);
  if (weekday < 0) return undefined;
  const dayOfWeek = (/** @type {number} */ day) =>
    (day - firstDayOfWeek + 7) % 7;
  return shifted(today, [
    7 + dayOfWeek(weekday) - dayOfWeek(today.getDay()),
    "day",
  ]);
}

/**
 * @param {string} text
 * @param {import("./natural-date.js").ParseTextContext} context
 * @returns {Date | undefined}
 */
export function naturalDate(text, context) {
  const typed = simple(text);
  const date = typed ? read(typed, context) : undefined;
  const year = date?.getFullYear() ?? 0;
  return year >= 1 && year <= LAST_YEAR ? date : undefined;
}
