/** A moment: a `Date`, epoch milliseconds, or an ISO date string. */
export type TimeValue = Date | number | string;

/** Whether a value is a day as `YYYY-MM-DD`, without a time. */
export function isDayOnly(value: unknown): value is string;

/**
 * Epoch milliseconds of a moment, or `NaN`. A day without a time, such as
 * `"2026-03-01"`, starts at local midnight, or in UTC with `utc`.
 */
export function toTime(value: unknown, utc?: boolean): number;
