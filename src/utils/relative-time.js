// @ts-check
import {
  getDateTimeFormatter,
  getRelativeTimeFormatter,
} from "./intl-formatter-cache.js";
import {
  diffCalendarDays,
  endOf,
  isTimeZone,
  resolveWeekStart,
  zonedParts,
} from "./zoned-time.js";

/** @typedef {"second" | "minute" | "hour" | "day" | "week" | "month" | "year"} RelativeTimeUnit */
/** @typedef {"nearest" | "floor" | "ceil"} RelativeTimeRound */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30.4375 * DAY;
const YEAR = 365.25 * DAY;

/**
 * Convert a `Date`, epoch number, or date string to epoch milliseconds.
 *
 * @param {Date | number | string | undefined} input
 * @returns {number}
 */
export function toTimestamp(input) {
  if (input instanceof Date) return input.getTime();
  if (typeof input === "number") return input;
  if (typeof input === "string") return Date.parse(input);
  return Number.NaN;
}

/**
 * Each unit, with the largest count it shows before the next unit takes
 * over: 59 seconds, 59 minutes, 23 hours, 6 days, 4 weeks, 11 months.
 *
 * @type {ReadonlyArray<{ unit: RelativeTimeUnit, ms: number, max: number }>}
 */
const UNITS = [
  { unit: "second", ms: SECOND, max: 59 },
  { unit: "minute", ms: MINUTE, max: 59 },
  { unit: "hour", ms: HOUR, max: 23 },
  { unit: "day", ms: DAY, max: 6 },
  { unit: "week", ms: WEEK, max: 4 },
  { unit: "month", ms: MONTH, max: 11 },
  { unit: "year", ms: YEAR, max: Number.POSITIVE_INFINITY },
];

/**
 * Rounding applies to the distance from now, not to the signed difference,
 * so the past and the future read the same count: under `"floor"`, 4 days
 * 13 hours reads "in 4 days" ahead and "4 days ago" behind.
 *
 * @type {Record<RelativeTimeRound, (count: number) => number>}
 */
const ROUND = { nearest: Math.round, floor: Math.floor, ceil: Math.ceil };

/**
 * How far below `count` units a distance still rounds to `count`: `"floor"`
 * reaches 3 at exactly 3 units, `"nearest"` at 2.5, and `"ceil"` just past 2.
 *
 * @type {Record<RelativeTimeRound, number>}
 */
const ROUND_OFFSET = { nearest: 0.5, floor: 0, ceil: 1 };

/**
 * Pick the unit for a distance. The distance is rounded in each unit before
 * the unit is picked, so 59.6 seconds rounds to 60 seconds and reads "in 1
 * minute", not "in 60 seconds".
 *
 * @param {number} abs - The distance from now.
 * @param {RelativeTimeRound} round
 * @returns {{ index: number; count: number }} `index` into `UNITS`.
 */
function pickUnit(abs, round) {
  const roundCount = ROUND[round] ?? Math.round;
  let index = 0;
  let count = roundCount(abs / UNITS[0].ms);
  while (count > UNITS[index].max) {
    index++;
    count = roundCount(abs / UNITS[index].ms);
  }
  return { index, count };
}

/**
 * Select the `Intl.RelativeTimeFormat` unit and value for a time difference.
 *
 * @param {number} diffMs - `target - now`; negative for the past.
 * @param {RelativeTimeRound} [round]
 * @returns {{ value: number; unit: RelativeTimeUnit }}
 */
function getRelativeTimeParts(diffMs, round = "nearest") {
  const { index, count } = pickUnit(Math.abs(diffMs), round);
  // `-0` for a past instant under half a second, so it reads "0 seconds ago".
  return { value: diffMs < 0 ? -count : count, unit: UNITS[index].unit };
}

/** From the cache, since `hostTimeZone` builds a formatter on each call. */
function localTimeZone() {
  const { timeZone } = getDateTimeFormatter(undefined).resolvedOptions();
  return isTimeZone(timeZone) ? timeZone : "UTC";
}

/** `UNITS` from here on are counted on a calendar. */
const DAY_INDEX = UNITS.findIndex(({ unit }) => unit === "day");

/**
 * How many days, weeks, months or years the calendar is apart, whatever the
 * hours between: 1 for any time tomorrow, or in next week.
 *
 * @param {RelativeTimeUnit} unit
 * @param {number} now
 * @param {number} timestamp
 * @param {string} timeZone
 * @param {string | undefined} locale
 * @returns {number}
 */
function calendarDistance(unit, now, timestamp, timeZone, locale) {
  if (unit === "day") return diffCalendarDays(now, timestamp, timeZone);
  const from = zonedParts(now, timeZone);
  if (unit === "week") {
    const weekStart = resolveWeekStart(
      locale ?? getRelativeTimeFormatter(locale).resolvedOptions().locale,
    );
    const dayOfWeek = (from.weekday - weekStart + 7) % 7;
    const days = diffCalendarDays(now, timestamp, timeZone);
    return Math.floor((dayOfWeek + days) / 7);
  }
  const to = zonedParts(timestamp, timeZone);
  const years = to.year - from.year;
  return unit === "year" ? years : years * 12 + to.month - from.month;
}

/**
 * The parts for `numeric: "auto"`. `Intl` has words for some counts, such as
 * "tomorrow", "next week" and, in German, "übermorgen". They name a place on
 * the calendar, so they are only right when the calendar is as far apart as
 * the count. Else one week, month or year is counted in the unit below: "in
 * 10 days" for a date in the week after next.
 *
 * @param {number} timestamp
 * @param {{ now: number, locale?: string, round: RelativeTimeRound, timeZone?: string }} options
 * @returns {{ value: number, unit: RelativeTimeUnit, numeric: "always" | "auto" }}
 */
function getCalendarParts(timestamp, options) {
  const { now, locale, round, timeZone = localTimeZone() } = options;
  const diffMs = timestamp - now;
  const { value, unit } = getRelativeTimeParts(diffMs, round);
  const index = UNITS.findIndex((entry) => entry.unit === unit);
  if (index < DAY_INDEX) return { value, unit, numeric: "auto" };

  // The nearest whole day is the one on the calendar. `"floor"` and `"ceil"`
  // are about the time that is left, so they keep their count.
  const nearest = round !== "floor" && round !== "ceil";
  const distance = calendarDistance(unit, now, timestamp, timeZone, locale);
  if (value === distance || (nearest && unit === "day")) {
    return { value: distance, unit, numeric: "auto" };
  }
  if (Math.abs(value) !== 1 || unit === "day") {
    return { value, unit, numeric: "always" };
  }
  const smaller = UNITS[index - 1];
  if (nearest && smaller.unit === "day") {
    const days = diffCalendarDays(now, timestamp, timeZone);
    return { value: days, unit: "day", numeric: "always" };
  }
  const count = ROUND[round](Math.abs(diffMs) / smaller.ms);
  return { value: value * count, unit: smaller.unit, numeric: "always" };
}

/**
 * Format `target` relative to `now` using `Intl.RelativeTimeFormat`.
 *
 * `timeZone` is the zone whose calendar decides when `numeric: "auto"` says
 * "tomorrow" or "next week". The host's when unset.
 *
 * @param {Date | number | string} target
 * @param {{ now?: number, locale?: string, numeric?: "always" | "auto", style?: "long" | "short" | "narrow", minUnit?: "second" | "minute", round?: RelativeTimeRound, timeZone?: string }} [options]
 * @returns {string} `""` when `target` is invalid.
 */
export function formatRelativeTime(target, options = {}) {
  const {
    now = Date.now(),
    locale,
    numeric = "auto",
    style = "long",
    minUnit = "second",
    round = "nearest",
    timeZone,
  } = options;
  const timestamp = toTimestamp(target);
  if (Number.isNaN(timestamp)) return "";

  // Under a minute, a coarse clock reads Intl's own word for the present,
  // such as "now", "jetzt" or "今", instead of counting seconds.
  if (minUnit === "minute" && Math.abs(timestamp - now) < MINUTE) {
    return getRelativeTimeFormatter(locale, { numeric: "auto", style }).format(
      0,
      "second",
    );
  }

  const parts =
    numeric === "auto"
      ? getCalendarParts(timestamp, { now, locale, round, timeZone })
      : { ...getRelativeTimeParts(timestamp - now, round), numeric };
  return getRelativeTimeFormatter(locale, {
    numeric: parts.numeric,
    style,
  }).format(parts.value, parts.unit);
}

/**
 * Whole milliseconds to wait for a distance `dt` away to be reached: on it
 * when the text changes at the boundary itself, 1 ms past it otherwise.
 *
 * @param {number} dt
 * @param {boolean} inclusive
 */
function waitFor(dt, inclusive) {
  return inclusive ? Math.ceil(dt) : Math.floor(dt) + 1;
}

/**
 * Milliseconds, at least 1, until `getRelativeTimeNextChange`'s text can
 * change because the calendar does: at the next midnight, or when the count
 * in the unit below the one of `index` does.
 *
 * @param {number} diffMs
 * @param {{ index: number, now: number, round: RelativeTimeRound, timeZone?: string }} options
 */
function waitForCalendar(diffMs, options) {
  const { index, now, round, timeZone = localTimeZone() } = options;
  const midnight = endOf("day", now, timeZone) + 1 - now;
  if (index === DAY_INDEX) return midnight;
  const { ms } = UNITS[index - 1];
  const roundCount = ROUND[round] ?? Math.round;
  const count = roundCount(Math.abs(diffMs) / ms);
  return Math.min(midnight, waitForCount(diffMs, { count, ms, round }));
}

/**
 * Milliseconds until a distance that reads `count` units of `ms` reads one
 * more, when it is behind, or one fewer, when it is ahead.
 *
 * @param {number} diffMs
 * @param {{ count: number, ms: number, round: RelativeTimeRound }} options
 */
function waitForCount(diffMs, { count, ms, round }) {
  const abs = Math.abs(diffMs);
  const offset = ROUND_OFFSET[round] ?? ROUND_OFFSET.nearest;
  // `"ceil"` reaches a count just past a whole unit, the others on a point.
  const ceil = round === "ceil";
  if (diffMs < 0) return waitFor((count + 1 - offset) * ms - abs, !ceil);
  return count - offset >= 0
    ? waitFor(abs - (count - offset) * ms, ceil)
    : Number.POSITIVE_INFINITY;
}

/**
 * Milliseconds, at least 1, until the text `formatRelativeTime` returns for
 * a difference of `diffMs` can next change as time passes. It holds until
 * then. In a few cases it reads the same after, as "now" does on both sides
 * of the present.
 *
 * `numeric: "auto"` also changes with the calendar, so it needs the `now`
 * that `diffMs` is from, and the `timeZone`, the host's when unset.
 *
 * @param {number} diffMs - `target - now`; negative for the past.
 * @param {{ round?: RelativeTimeRound, minUnit?: "second" | "minute", numeric?: "always" | "auto", now?: number, timeZone?: string }} [options]
 * @returns {number}
 */
export function getRelativeTimeNextChange(diffMs, options = {}) {
  const {
    round = "nearest",
    minUnit = "second",
    numeric = "auto",
    now = Date.now(),
    timeZone,
  } = options;
  const abs = Math.abs(diffMs);

  // "now" holds until the instant is a minute behind.
  if (minUnit === "minute" && abs < MINUTE) {
    return Math.max(1, waitFor(diffMs + MINUTE, true));
  }

  const { index, count } = pickUnit(abs, round);
  const { ms } = UNITS[index];
  let wait = waitForCount(diffMs, { count, ms, round });
  if (numeric === "auto" && index >= DAY_INDEX) {
    const options = { index, now, round, timeZone };
    wait = Math.min(wait, waitForCalendar(diffMs, options));
  }

  // Behind: the distance only grows.
  if (diffMs < 0) return Math.max(1, wait);

  // Ahead: it shrinks until the unit below takes over or the instant passes.
  wait = Math.min(wait, waitFor(abs, false));
  if (index > 0) {
    const offset = ROUND_OFFSET[round] ?? ROUND_OFFSET.nearest;
    const smaller = UNITS[index - 1];
    const start = (smaller.max + 1 - offset) * smaller.ms;
    wait = Math.min(wait, waitFor(abs - start, round === "ceil"));
  }
  if (minUnit === "minute") wait = Math.min(wait, waitFor(abs - MINUTE, false));
  return Math.max(1, wait);
}
