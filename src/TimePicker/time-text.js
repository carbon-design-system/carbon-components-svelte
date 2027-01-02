// @ts-check
import {
  getDateTimeFormatter,
  getNumberFormatter,
} from "../utils/intl-formatter-cache.js";

const DAY = 1440;

const VALUE = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;
// 9, 930, 9:30, 9.30, 14h, 14h30, 9:30:00
const DIGITS = /^(\d{1,2})(?:[:.,h]?([0-5]\d)(?:[:.][0-5]\d)?)?(?:h|uhr)?$/;
const SPACE_BETWEEN_DIGITS = /(\d)\s+(?=\d)/g;
// Spaces, and the marks that a pasted right-to-left time can hold.
const SPACES_AND_MARKS = /[\s\u200e\u200f\u061c\u2066-\u2069]/g;

/** @param {number} minutes */
function toDate(minutes) {
  return new Date(Date.UTC(2026, 0, 5, 0, minutes));
}

/** @param {string} locale */
function timeFormatter(locale) {
  return getDateTimeFormatter(locale, { timeStyle: "short", timeZone: "UTC" });
}

/**
 * How many minutes `to` is after `from`, over midnight if it is earlier.
 * @param {number} from
 * @param {number} to
 */
export function minutesBetween(from, to) {
  return (to - from + DAY) % DAY;
}

/**
 * Minutes after midnight for an `HH:mm` value.
 * @param {string | null | undefined} value
 * @returns {number | undefined}
 */
export function toMinutes(value) {
  const match = VALUE.exec(value ?? "");
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
}

/**
 * @param {number} minutes After midnight; past the end of the day it starts over.
 * @returns {string} `HH:mm`
 */
export function toValue(minutes) {
  const time = ((minutes % DAY) + DAY) % DAY;
  const pad = (/** @type {number} */ n) => String(n).padStart(2, "0");
  return `${pad(Math.floor(time / 60))}:${pad(time % 60)}`;
}

/**
 * A time as the locale writes it, such as "2:30 PM" or "14:30".
 * @param {number} minutes
 * @param {string} locale
 */
export function formatTime(minutes, locale) {
  // Engines disagree on the space before AM and PM.
  return timeFormatter(locale).format(toDate(minutes)).replace(/\s/g, " ");
}

/**
 * @param {string} text
 * @param {string} locale
 */
function toLatinDigits(text, locale) {
  let latin = text;
  // `ar-EG-u-nu-latn` shows Latin digits, and people still type Arabic ones.
  for (const tag of new Set([locale, new Intl.Locale(locale).baseName])) {
    const formatter = getNumberFormatter(tag, { useGrouping: false });
    for (let digit = 0; digit < 10; digit++) {
      latin = latin.replaceAll(formatter.format(digit), String(digit));
    }
  }
  return latin;
}

/** @param {string} text */
function normalize(text) {
  return text.normalize("NFKC").toLowerCase().replace(SPACES_AND_MARKS, "");
}

/**
 * What the locale writes beside an hour, "" for a 24-hour clock. Not only AM
 * and PM: Hindi and Traditional Chinese split the day into more parts.
 * @param {number} hour
 * @param {string} locale
 */
function periodName(hour, locale) {
  const part = timeFormatter(locale)
    .formatToParts(toDate(hour * 60))
    .find(({ type }) => type === "dayPeriod");
  return part ? normalize(part.value) : "";
}

/**
 * @typedef {{ name: string; includes: (hour: number) => boolean }} Period
 * @param {string} name
 * @param {(hour: number) => boolean} includes
 * @returns {Period}
 */
function period(name, includes) {
  return { name, includes };
}

/**
 * Take a part of the day, such as "PM", off either end of the text.
 * @param {string} text
 * @param {string} locale
 * @returns {{ rest: string; includes: ((hour: number) => boolean) | undefined }}
 */
function takePeriod(text, locale) {
  const local = Array.from({ length: 24 }, (_, hour) =>
    periodName(hour, locale),
  );
  /** @type {Period[]} */
  const names = [
    ...[...new Set(local)]
      .filter(Boolean)
      .map((name) => period(name, (hour) => local[hour] === name)),
    ...["a.m.", "am", "a"].map((name) => period(name, (hour) => hour < 12)),
    ...["p.m.", "pm", "p"].map((name) => period(name, (hour) => hour >= 12)),
  ];
  for (const { name, includes } of names) {
    if (text.endsWith(name)) {
      return { rest: text.slice(0, -name.length), includes };
    }
    if (text.startsWith(name)) {
      return { rest: text.slice(name.length), includes };
    }
  }
  return { rest: text, includes: undefined };
}

/**
 * Read a typed time: 9, 930, 9:30, 9.30, 2pm, 2:30 p.m., 14h30, noon,
 * midnight, and what `formatTime` writes in the locale.
 * @param {string} text
 * @param {string} locale
 * @returns {number | undefined} Minutes after midnight, or nothing for a text that isn't a time.
 */
export function parseTime(text, locale) {
  const typed = normalize(
    toLatinDigits(text, locale).replace(SPACE_BETWEEN_DIGITS, "$1:"),
  );
  if (typed === "noon") return 720;
  if (typed === "midnight") return 0;

  const { rest, includes } = takePeriod(typed, locale);
  const match = DIGITS.exec(rest);
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hour === 24 && minutes === 0) return 0;
  if (hour > 23) return undefined;
  if (!includes) return hour * 60 + minutes;

  const hours = hour > 12 ? [hour] : [hour % 12, (hour % 12) + 12];
  const found = hours.find(includes);
  return found === undefined ? undefined : found * 60 + minutes;
}

/**
 * Whether a time is from `min` to `max`. With `min` after `max`, the range
 * goes over midnight.
 * @param {number} minutes
 * @param {number | undefined} min
 * @param {number | undefined} max
 */
export function isInRange(minutes, min = 0, max = DAY - 1) {
  return min <= max
    ? minutes >= min && minutes <= max
    : minutes >= min || minutes <= max;
}

/**
 * The times of the list, one every `step` minutes for up to a day. They
 * start at `min`, or one step after `after`.
 * @param {{ step: number; min?: number; max?: number; after?: number }} options
 * @returns {number[]} Minutes after midnight.
 */
export function listTimes({ step, min, max, after }) {
  const size = Math.max(1, Math.floor(step) || 1);
  const start = after ?? min ?? 0;
  const times = [];
  for (
    let passed = after === undefined ? 0 : size;
    passed < DAY;
    passed += size
  ) {
    const time = (start + passed) % DAY;
    if (isInRange(time, min, max)) times.push(time);
  }
  return times;
}
