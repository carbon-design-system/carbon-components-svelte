import type {
  DateRangePreset,
  DateRangePresetContext,
} from "./date-presets.js";

/** The first and last day, both at midnight in the local time zone. */
export interface DateRange {
  from: Date;
  to: Date;
}

/**
 * The `id` of a named range, which moves with today, or two days that stay,
 * written as "2026-12-02".
 */
export type DateRangeValue = { preset: string } | { from: string; to: string };

export interface DateRangeLimits {
  min?: Date;
  max?: Date;
  maxRangeDays?: number;
}

export function readDay(value: unknown): Date | undefined;

export function writeDay(date: Date): string;

export function countDays(range: DateRange): number;

export function rangeBefore(range: DateRange): DateRange;

export function presetRange(
  preset: DateRangePreset,
  context: DateRangePresetContext,
  limits: DateRangeLimits,
): DateRange | undefined;

export function resolveValue(
  value: null | undefined | DateRangeValue,
  presets: ReadonlyArray<DateRangePreset>,
  context: DateRangePresetContext,
  limits: DateRangeLimits,
): { preset?: DateRangePreset; range?: DateRange };

export function rangeInWords(range: DateRange, locale: string): string;
