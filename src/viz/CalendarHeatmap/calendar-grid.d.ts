import type { TimeValue } from "../utils/time-value.js";

export type CalendarGridOptions<T> = {
  date: (row: T, index: number) => TimeValue;
  value: (row: T, index: number) => number | null | undefined;
  /** Defaults to the year of the latest date, or the current year. */
  year?: number;
  /** The first day of the week, 0 for Sunday. @default 0 */
  weekStart?: number;
  utc?: boolean;
};

export type CalendarDay<T> = {
  /** `YYYY-MM-DD` */
  day: string;
  /** Midnight of the day in UTC, for a formatter in UTC. */
  time: number;
  /** The sum of the day's rows, or `null` for a day with none. */
  value: number | null;
  rows: T[];
};

export type CalendarGrid<T> = {
  year: number;
  /** Seven rows, each with a slot per week. `null` is outside the year. */
  weekdays: { weekday: number; days: (CalendarDay<T> | null)[] }[];
  /** The weeks from the first of a month to the first of the next. */
  months: { time: number; weeks: number }[];
  weeks: number;
  /** The lowest and the highest sum, or `[0, 0]`. */
  extent: [number, number];
  /** Days with a value, first to last. */
  filled: CalendarDay<T>[];
};

/**
 * The days of a year, a column per week. Rows of the same day are summed.
 */
export function buildCalendarGrid<T>(
  rows: ReadonlyArray<T>,
  options: CalendarGridOptions<T>,
): CalendarGrid<T>;
