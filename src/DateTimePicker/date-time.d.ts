import type { Readable } from "svelte/store";

export interface DateTime {
  /** `YYYY-MM-DD` */
  day: string;
  /** After midnight. */
  minutes: number;
  /** Minutes on a clock without time zones, to compare and to add. */
  stamp: number;
}

export type Half = "date" | "time";

export interface HalfView {
  /** Draws the outline and the icon of an error. */
  invalid: boolean;
  warn: boolean;
  /** Takes part in the error, which the whole field can show. */
  wrong: boolean;
}

/** What a `DateTimePicker` shows in its halves. */
export interface DateTimeView {
  date: HalfView;
  time: HalfView;
  /** The id of the error, if there is one. */
  errorId: string | undefined;
  /** The length, in the label line of the fluid time. */
  duration: string;
  /** An error that no half knows about, which keeps the form from sending. */
  blocked: string;
}

/** Set by `DateTimePicker`; read by `DatePickerInput` and `TimePicker`. */
export interface DateTimeContext {
  view: Readable<DateTimeView>;
  /** The error a half has found itself. It draws none of its text. */
  report: (half: Half, error: string | undefined) => void;
}

export const DAY: number;

export function toDay(date: Date): string;
export function toDate(day: string): Date | undefined;

/** Reads "2026-12-12T23:00". Nothing for a text with a time zone. */
export function readValue(
  value: string | null | undefined,
): DateTime | undefined;

export function toStamp(day: string, minutes: number): number;
export function fromStamp(stamp: number): { day: string; time: string };
export function addDays(day: string, count: number): string;

/** The order of day, month and year in the locale, such as "d.m.Y". */
export function withLatinDigits(locale: string): string;

export function dateFormatOf(locale: string): string;
export function placeholderOf(format: string): string;
export function formatDay(day: string, format: string): string;
export function dayOfText(
  text: unknown,
  format: string,
  locale: string,
): string;

export interface TextContext {
  format: string;
  locale: string;
  /** A day without a year is the first one from here. */
  after?: string;
}

/** Reads a day alone. `missing` for one that the calendar doesn't have. */
export function readDate(
  text: string,
  context: TextContext,
): { date?: Date; missing?: boolean };

/** Reads a date with a time after it. */
export function readDateTime(
  typed: string,
  context: TextContext,
): { day: string; time: string } | undefined;

/** "December 12, 11:00 PM", with the year if it isn't the one of `near`. */
export function inWords(
  dateTime: DateTime,
  locale: string,
  near: string,
): string;
