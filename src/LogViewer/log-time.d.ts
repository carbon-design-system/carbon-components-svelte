type Time = Date | number | string | undefined;

/** `"10:47:54.983"`, or `""` for a time that can't be read. */
export function formatClock(time: Time, timeZone: string): string;

/** `"2026-12-24T10:47:54.983+01:00"`, or `""`. */
export function formatIso(time: Time, timeZone: string): string;

/**
 * The time in full, and in UTC next to it. `utc` is empty where the zone is at
 * UTC, and has the date only where it is another day.
 */
export function describeTime(
  time: Time,
  timeZone: string,
  locale: string | undefined,
): { local: string; utc: string } | null;
