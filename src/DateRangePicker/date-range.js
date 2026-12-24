// @ts-check
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";

/**
 * @typedef {import("./date-range.js").DateRange} DateRange
 * @typedef {import("./date-range.js").DateRangeLimits} DateRangeLimits
 * @typedef {import("./date-range.js").DateRangeValue} DateRangeValue
 * @typedef {import("./date-presets.js").DateRangePreset} DateRangePreset
 * @typedef {import("./date-presets.js").DateRangePresetContext} DateRangePresetContext
 */

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

/**
 * Reads "2026-12-02" as a local day. `new Date()` would read it as UTC,
 * the day before in the Americas.
 *
 * @param {unknown} value
 * @returns {Date | undefined}
 */
export function readDay(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return undefined;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  const match = typeof value === "string" ? ISO_DAY.exec(value) : null;
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : undefined;
}

/** @param {Date} date */
export function writeDay(date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** @param {DateRange} range */
export function countDays({ from, to }) {
  // In UTC, so a change to daylight saving time is not an hour short.
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / DAY_MS) + 1;
}

/**
 * As many days, right before.
 *
 * @param {DateRange} range
 * @returns {DateRange}
 */
export function rangeBefore(range) {
  const { from } = range;
  const days = countDays(range);
  const [year, month, day] = [
    from.getFullYear(),
    from.getMonth(),
    from.getDate(),
  ];
  return {
    from: new Date(year, month, day - days),
    to: new Date(year, month, day - 1),
  };
}

/**
 * The days of a preset, cut to the limits. `undefined` when none of them can
 * be picked, or more than `maxRangeDays` are left.
 *
 * @param {DateRangePreset} preset
 * @param {DateRangePresetContext} context
 * @param {DateRangeLimits} limits
 * @returns {DateRange | undefined}
 */
export function presetRange(preset, context, { min, max, maxRangeDays }) {
  if (preset.disabled) return undefined;
  const [first, last] = preset.value(context).map(readDay);
  if (!(first && last)) return undefined;
  const range = {
    from: min && min > first ? min : first,
    to: max && max < last ? max : last,
  };
  if (range.from > range.to) return undefined;
  if (maxRangeDays && countDays(range) > maxRangeDays) return undefined;
  return range;
}

/**
 * @param {null | undefined | DateRangeValue} value
 * @param {ReadonlyArray<DateRangePreset>} presets
 * @param {DateRangePresetContext} context
 * @param {DateRangeLimits} limits
 * @returns {{ preset?: DateRangePreset, range?: DateRange }}
 */
export function resolveValue(value, presets, context, limits) {
  if (!value) return {};
  if ("preset" in value) {
    const preset = presets.find(({ id }) => id === value.preset);
    const range = preset && presetRange(preset, context, limits);
    return range ? { preset, range } : {};
  }
  const from = readDay(value.from);
  const to = readDay(value.to);
  return from && to && from <= to ? { range: { from, to } } : {};
}

/**
 * "Nov 3 – Dec 2, 2026"
 *
 * @param {DateRange} range
 * @param {string} locale
 */
export function rangeInWords({ from, to }, locale) {
  return getDateTimeFormatter(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    calendar: "gregory",
  }).formatRange(from, to);
}
