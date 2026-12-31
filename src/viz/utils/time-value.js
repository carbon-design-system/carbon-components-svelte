// @ts-check

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** @param {unknown} value */
export const isDayOnly = (value) =>
  typeof value === "string" && DAY_ONLY.test(value);

/**
 * Epoch milliseconds of a moment, or `NaN`. JavaScript reads a day without a
 * time as midnight in Greenwich, which is the day before in New York. Here it
 * is local midnight, unless `utc`.
 *
 * @param {unknown} value
 * @param {boolean} [utc]
 * @returns {number}
 */
export function toTime(value, utc = false) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;
  return Date.parse(!utc && DAY_ONLY.test(value) ? `${value}T00:00` : value);
}
