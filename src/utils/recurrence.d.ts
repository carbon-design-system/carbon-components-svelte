export type Weekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";
export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type RecurrenceWeekday = { day: Weekday; nth?: number };
export type RecurrenceRule = {
  freq: RecurrenceFrequency;
  interval: number;
  byDay?: RecurrenceWeekday[];
  byMonthDay?: number[];
  byMonth?: number[];
  weekStart?: Weekday;
  count?: number;
  until?: Date;
};
export type CalendarDay = { year: number; month: number; day: number };
/** What happens to a date that can't be used. */
export type DisabledAction = "skip" | "next";
export type PlannedDay = {
  day: CalendarDay;
  /** `merged`: the next free day already has a date. */
  status: "on" | "skipped" | "moved" | "merged";
  reason?: string;
  /** The next free day, with `moved` and `merged`. */
  to?: CalendarDay;
};

/** Indexed like `Date#getDay()`. */
export const WEEKDAYS: readonly Weekday[];

export function daysInMonth(year: number, month: number): number;

export function parseRRule(text: string): RecurrenceRule | null;

export function formatRRule(rule: RecurrenceRule): string;

export function occurrenceDays(
  rule: RecurrenceRule,
  start: CalendarDay,
  options?: { limit?: number; from?: CalendarDay },
): CalendarDay[];

export function plannedDays(
  rule: RecurrenceRule,
  start: CalendarDay,
  disabledReason?: (date: Date) => string | null | undefined,
  disabledAction?: DisabledAction,
): Generator<PlannedDay>;

export function calendarDayOf(date: Date): CalendarDay;

export function occurrences(
  rule: RecurrenceRule,
  start: Date,
  options?: {
    limit?: number;
    from?: Date;
    /** Say why a date can't be used. */
    disabledReason?: (date: Date) => string | null | undefined;
    disabledAction?: DisabledAction;
  },
): Date[];

export function monthlyChoices(start: CalendarDay): Array<{
  id: "day" | "nth" | "lastWeekday" | "lastDay";
  byMonthDay?: number[];
  byDay?: RecurrenceWeekday[];
}>;
