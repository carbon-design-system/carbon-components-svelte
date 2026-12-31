// @ts-check
import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
import {
  dayKey,
  formatUtcOffset,
  offsetOf,
  zonedParts,
} from "../utils/zoned-time.js";

const MINUTE = 60_000;

/** @param {number} number @param {number} [width] */
const pad = (number, width = 2) => String(number).padStart(width, "0");

/**
 * @param {Date | number | string | undefined} time
 * @returns {number | null}
 */
function toInstant(time) {
  const instant = time === undefined ? Number.NaN : new Date(time).getTime();
  return Number.isNaN(instant) ? null : instant;
}

/**
 * @param {number} instant
 * @param {string} timeZone
 */
function clockAt(instant, timeZone) {
  const parts = zonedParts(instant, timeZone);
  const clock = [parts.hour, parts.minute, parts.second]
    .map((part) => pad(part))
    .join(":");
  return `${clock}.${pad(parts.millisecond, 3)}`;
}

/**
 * @param {Date | number | string | undefined} time
 * @param {string} timeZone
 */
export function formatClock(time, timeZone) {
  const instant = toInstant(time);
  return instant === null ? "" : clockAt(instant, timeZone);
}

/**
 * @param {Date | number | string | undefined} time
 * @param {string} timeZone
 */
export function formatIso(time, timeZone) {
  const instant = toInstant(time);
  if (instant === null) return "";
  const offset = Math.round(offsetOf(instant, timeZone) / MINUTE);
  const size = Math.abs(offset);
  const zone = offset
    ? `${offset < 0 ? "-" : "+"}${pad(Math.floor(size / 60))}:${pad(size % 60)}`
    : "Z";
  return `${dayKey(instant, timeZone)}T${clockAt(instant, timeZone)}${zone}`;
}

/**
 * @param {Date | number | string | undefined} time
 * @param {string} timeZone
 * @param {string | undefined} locale
 */
export function describeTime(time, timeZone, locale) {
  const instant = toInstant(time);
  if (instant === null) return null;
  /** @param {string} zone */
  const dayAndClock = (zone) => {
    const day = getDateTimeFormatter(locale, {
      dateStyle: "medium",
      timeZone: zone,
    }).format(instant);
    return `${day}, ${clockAt(instant, zone)}`;
  };
  const name = formatUtcOffset(offsetOf(instant, timeZone));
  if (name === "UTC") return { local: `${dayAndClock("UTC")} UTC`, utc: "" };
  const sameDay = dayKey(instant, timeZone) === dayKey(instant, "UTC");
  return {
    local: `${dayAndClock(timeZone)} ${name}`,
    utc: `${sameDay ? clockAt(instant, "UTC") : dayAndClock("UTC")} UTC`,
  };
}
