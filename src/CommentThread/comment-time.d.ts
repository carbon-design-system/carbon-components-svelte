/**
 * The time of day for today, the day for this year, and the date with its
 * year before that and while there is no clock, as on the server.
 */
export function commentTime(
  time: number,
  context: { now?: number; locale?: string; timeZone?: string },
): string;
