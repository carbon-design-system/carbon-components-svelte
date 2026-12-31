// @ts-check
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
import { dayNumber } from "../utils/timeline.js";

const DAY = 86_400_000;

/**
 * The time of day for today, the day for this year, and the date with its
 * year before that and while there is no clock, as on the server.
 *
 * @param {number} time
 * @param {{ now?: number, locale?: string, timeZone?: string }} context
 * @returns {string}
 */
export function commentTime(time, { now, locale, timeZone }) {
  const today = now === undefined ? undefined : dayNumber(now, timeZone);
  const day = dayNumber(time, timeZone);
  if (day === today) {
    return getDateTimeFormatter(locale, {
      timeZone,
      timeStyle: "short",
    }).format(time);
  }
  const isThisYear =
    today !== undefined &&
    new Date(day * DAY).getUTCFullYear() ===
      new Date(today * DAY).getUTCFullYear();
  return getDateTimeFormatter(locale, {
    timeZone,
    month: "short",
    day: "numeric",
    ...(isThisYear ? {} : { year: "numeric" }),
  }).format(time);
}
