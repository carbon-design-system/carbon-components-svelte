/** A moment: a `Date`, epoch milliseconds, or an ISO date string. */
export type TimeValue = Date | number | string;

/**
 * Epoch milliseconds of a moment, or `NaN`. A day without a time, such as
 * `"2026-03-01"`, starts at local midnight, or in UTC with `utc`.
 */
export function toTime(value: unknown, utc?: boolean): number;
