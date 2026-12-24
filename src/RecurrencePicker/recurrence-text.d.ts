import type { RecurrenceRule, Weekday } from "../utils/recurrence.js";

export type RecurrenceFormat = {
  weekday: (day: Weekday, width?: "long" | "short") => string;
  /** `month` is 0-based. */
  month: (month: number, width?: "long" | "short") => string;
  list: (items: string[]) => string;
  date: (year: number, month: number, day: number) => string;
  fullDate: (year: number, month: number, day: number) => string;
  /** Without the year. */
  shortDate: (year: number, month: number, day: number) => string;
  unit: (unit: "day" | "week" | "month" | "year", count: number) => string;
};

export type RecurrencePickerText = {
  repeats: string;
  doesNotRepeat: string;
  custom: string;
  unsupported: string;
  unsupportedHelp: string;
  interval: string;
  unit: string;
  weekdays: string;
  monthlyPattern: string;
  monthDay: (day: number) => string;
  /** `nth` is `-1` for the last. */
  monthNth: (nth: number, weekday: string) => string;
  monthLastDay: string;
  ends: string;
  never: string;
  afterCount: string;
  onDate: string;
  count: string;
  until: string;
  preview: string;
  more: string;
  /** In place of the dates when the rule has none. */
  noDates: string;
  /** Said when some months don't have the day. */
  monthsSkipped: (day: number) => string;
  /** Said for February 29. */
  yearsSkipped: string;
  useLastDay: string;
  skipped: (reason: string) => string;
  /** `from` is the day before the move. */
  moved: (reason: string, from: string) => string;
  /** `to` is a day that already has a date. */
  merged: (reason: string, to: string) => string;
  disabledAction: string;
  skip: string;
  next: string;
};

export type RecurrenceSummaryContext = {
  locale: string;
  startDate: Date;
  format: RecurrenceFormat;
};

export function createFormat(locale: string): RecurrenceFormat;

export const DEFAULT_TEXT: RecurrencePickerText;

export function defaultSummary(
  rule: RecurrenceRule,
  context: RecurrenceSummaryContext,
): string;
