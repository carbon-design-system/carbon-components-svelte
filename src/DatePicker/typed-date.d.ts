import type { CalendarLocale } from "./calendar-dates.js";

export interface TypedDateContext {
  /** Its order of day and month is the first one tried. */
  format: string;
  locale: unknown;
  l10n: CalendarLocale;
  today: Date;
  /** The start of the range, for a date without a year that ends it. */
  after?: Date;
  min?: Date;
  max?: Date;
  /** Take a year of four digits only. */
  needsFullYear?: boolean;
}

export interface TypedDate {
  /** `undefined` when the calendar has no such day. */
  date?: Date;
  /** The date with the day and the month typed the other way around. */
  other?: Date;
  /** The text is a date, but the calendar doesn't have it. */
  missing?: boolean;
}

/** Reads a date that isn't in the field's format. */
export function readTypedDate(
  typed: string,
  context: TypedDateContext,
): TypedDate | undefined;

/** `text` without case, accents and direction marks, and with Latin digits. */
export function plain(text: string): string;
