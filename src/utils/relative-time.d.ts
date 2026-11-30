export type RelativeTimeUnit =
  "second" | "minute" | "hour" | "day" | "week" | "month" | "year";

/**
 * How the distance from now rounds in the shown unit. It applies to the
 * distance, so `"floor"` reads 4 days 13 hours as "in 4 days" ahead and
 * "4 days ago" behind.
 */
export type RelativeTimeRound = "nearest" | "floor" | "ceil";

/** Convert a `Date`, epoch number, or date string to epoch milliseconds. */
export function toTimestamp(input: Date | number | string | undefined): number;

/** Format `target` relative to `now`; `""` when `target` is invalid. */
export function formatRelativeTime(
  target: Date | number | string,
  options?: {
    now?: number;
    locale?: string;
    numeric?: "always" | "auto";
    style?: "long" | "short" | "narrow";
    minUnit?: "second" | "minute";
    round?: RelativeTimeRound;
  },
): string;

/** Adaptive refresh interval: only fire when the displayed unit can change. */
export function getRelativeTimeRefreshMs(diffMs: number): number;
