/**
 * Calendar-aware time ticks: values land on real boundaries (midnight, the
 * first of the month) instead of fixed millisecond multiples.
 */

export type TimeInterval =
  "second" | "minute" | "hour" | "day" | "week" | "month" | "year";

export type TimeTickOptions = {
  /** Align to UTC boundaries instead of local time. @default false */
  utc?: boolean;
};

export type TimeTicks = {
  interval: TimeInterval;
  /** Number of `interval` units between ticks. */
  step: number;
  /** Tick positions as epoch milliseconds, ascending. */
  values: number[];
};

/**
 * About `count` tick values across `[start, end]` on calendar boundaries,
 * in local time unless `utc` is set. Bounds may be given in either order.
 */
export function timeTicks(
  start: Date | number,
  end: Date | number,
  count?: number,
  options?: TimeTickOptions,
): TimeTicks;

/**
 * Tick label formatter matched to `interval`, backed by the shared
 * `Intl.DateTimeFormat` cache.
 */
export function timeTickFormat(
  interval: TimeInterval,
  locale?: string,
  options?: { utc?: boolean },
): (ms: number) => string;

/**
 * Tick label formatter for an axis: where a day ends within it, a tick at
 * midnight says the date.
 */
export function axisTimeFormat(
  interval: TimeInterval,
  domain: readonly [number, number],
  locale?: string,
  options?: { utc?: boolean },
): (ms: number) => string;

/**
 * How a moment is written on its own: with the time of day where the axis
 * shows less than two days.
 */
export function momentFormat(
  span: number,
  locale?: string,
  options?: { utc?: boolean },
): (ms: number) => string;

export function isMidnight(ms: number, utc?: boolean): boolean;

/** Midnight some days after a moment. */
export function midnight(ms: number, days: number, utc?: boolean): number;

export type TimeAxisOptions = {
  /** The width of a label, in pixels. */
  measure: (label: string) => number;
  locale?: string;
  utc?: boolean;
};

export type TimeAxisTick = { value: number; x: number; label: string };

/** As many ticks as fit in `width` pixels without two labels that touch. */
export function timeAxis(
  domain: readonly [number, number],
  width: number,
  options: TimeAxisOptions,
): TimeAxisTick[];
