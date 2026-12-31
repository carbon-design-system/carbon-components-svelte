import type { CalendarLocale } from "./calendar-dates.js";

export interface ParseTextContext {
  /** Today, at midnight. */
  today: Date;
  locale: string | Partial<CalendarLocale>;
  dateFormat: string;
  /** From 0 (Sunday) to 6 (Saturday). */
  firstDayOfWeek: number;
}

/**
 * Reads the words for a date, such as "tomorrow", "in 2 weeks", "3 days ago",
 * "next month" or "friday", in the language of `locale` and in English. For
 * the `parseText` of a `DatePicker`.
 */
export function naturalDate(
  text: string,
  context: ParseTextContext,
): Date | undefined;
