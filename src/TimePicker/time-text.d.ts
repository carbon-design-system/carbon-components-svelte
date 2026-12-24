/** How many minutes `to` is after `from`, over midnight if it is earlier. */
export function minutesBetween(from: number, to: number): number;

/** Minutes after midnight for an `HH:mm` value. */
export function toMinutes(value: string | null | undefined): number | undefined;

/** `HH:mm` for minutes after midnight. */
export function toValue(minutes: number): string;

/** A time as the locale writes it, such as "2:30 PM" or "14:30". */
export function formatTime(minutes: number, locale: string): string;

/**
 * Read a typed time: 9, 930, 9:30, 9.30, 2pm, 2:30 p.m., 14h30, noon,
 * midnight, and what `formatTime` writes in the locale.
 */
export function parseTime(text: string, locale: string): number | undefined;

/**
 * Whether a time is from `min` to `max`. With `min` after `max`, the range
 * goes over midnight.
 */
export function isInRange(minutes: number, min?: number, max?: number): boolean;

/**
 * The times of the list, one every `step` minutes for up to a day. They
 * start at `min`, or one step after `after`.
 */
export function listTimes(options: {
  step: number;
  min?: number;
  max?: number;
  after?: number;
}): number[];
