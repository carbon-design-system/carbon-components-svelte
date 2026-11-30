// @ts-check
import { getRelativeTimeFormatter } from "./intl-formatter-cache.js";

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
 * Select the `Intl.RelativeTimeFormat` unit and value for a time difference.
 * The distance is rounded in each unit before the unit is picked, so 59.6
 * seconds rounds to 60 seconds and reads "in 1 minute", not "in 60 seconds".
 *
 * @param {number} diffMs - `target - now`; negative for the past.
 * @param {RelativeTimeRound} [round]
 * @returns {{ value: number; unit: RelativeTimeUnit }}
 */
function getRelativeTimeParts(diffMs, round = "nearest") {
  const roundCount = ROUND[round] ?? Math.round;
  const abs = Math.abs(diffMs);
  let index = 0;
  let count = roundCount(abs / UNITS[0].ms);
  while (count > UNITS[index].max) {
    index++;
    count = roundCount(abs / UNITS[index].ms);
  }
  // `-0` for a past instant under half a second, so it reads "0 seconds ago".
  return { value: diffMs < 0 ? -count : count, unit: UNITS[index].unit };
}

/**
 * Format `target` relative to `now` using `Intl.RelativeTimeFormat`.
 *
 * @param {Date | number | string} target
 * @param {{ now?: number, locale?: string, numeric?: "always" | "auto", style?: "long" | "short" | "narrow", minUnit?: "second" | "minute", round?: RelativeTimeRound }} [options]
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

  const { value, unit } = getRelativeTimeParts(timestamp - now, round);
  return getRelativeTimeFormatter(locale, { numeric, style }).format(
    value,
    unit,
  );
}

/**
 * Adaptive refresh interval: only fire when the displayed unit can change.
 *
 * @param {number} diffMs
 * @returns {number}
 */
export function getRelativeTimeRefreshMs(diffMs) {
  const abs = Math.abs(diffMs);

  if (abs < MINUTE) return 1000;
  if (abs < HOUR) return 60_000;
  return 3_600_000;
}
