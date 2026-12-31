import type { TypedDate } from "./typed-date.js";

/**
 * Whether `format` writes both the day and the month as numbers, with
 * neither a spelled month nor a leading year.
 */
export function hasNumericDayAndMonth(format: string): boolean;

/**
 * `date` with its day and month swapped, or `undefined` when no swap gives
 * another date.
 */
export function swapDayAndMonth(date: Date): Date | undefined;

/** `date` in words, in `locale`'s long date style. */
export function formatDateInWords(date: Date, locale: unknown): string;

/** The direction to lay the read-back text out in. */
export function readBackDirection(locale: unknown): "ltr" | "rtl" | undefined;

/** Whether `format` names a day, and not only a month or a year. */
export function hasDay(format: string): boolean;

/**
 * The weekday of `date` and how far it is from `today`, now when unset:
 * "Monday, in 12 days".
 */
export function formatWeekdayAndDistance(
  date: Date,
  locale: unknown,
  today?: Date,
): string;

export interface OtherReading {
  /** The date in `dateFormat`. */
  value: string;
  question: string;
  /** The parts of the question around `label`, the part to press. */
  before: string;
  label: string;
  after: string;
}

export interface ReadBackOptions {
  dateFormat: string;
  locale: unknown;
  parseDate?: (text: string, format: string) => Date | undefined;
  /** Reads a text as the calendar does, for a picker that has one. */
  readTyped?: (text: string, input: HTMLInputElement) => TypedDate;
  /** Read back each date, not only one with two readings. */
  always: boolean;
  /** Without `readTyped`, whether a typed date can have two readings. */
  swappable: boolean;
  text: (date: Date, locale: any) => string;
  otherText: (date: string) => string;
  isEnabled?: (date: Date) => boolean;
}

export interface ReadBack {
  replacesHelper: boolean;
  read: (
    typed: string,
    committed: string,
    input: HTMLInputElement,
  ) => null | { text: string; other?: OtherReading };
}

/** Builds the read-back of one picker, for the text of one of its inputs. */
export function createReadBack(options: ReadBackOptions): ReadBack;
