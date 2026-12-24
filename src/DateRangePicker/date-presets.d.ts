/** What a named range is counted from, each time it is read. */
export interface DateRangePresetContext {
  today: Date;
  /** The first day of the week, 0 (Sunday) to 6 (Saturday). */
  firstDayOfWeek: number;
}

/** The first and last day of a named range. */
export type DateRangePresetValue = (
  context: DateRangePresetContext,
) => [Date, Date];

/** A named range, such as "Last 30 days". */
export interface DateRangePreset {
  /** Kept in `value`, so it should stay the same when the label changes. */
  id: string;
  label: string;
  value: DateRangePresetValue;
  disabled?: boolean;
}

/** Values for the `presets` of `DateRangePicker`. */
export const datePresets: Readonly<{
  today: DateRangePresetValue;
  yesterday: DateRangePresetValue;
  /** The last `days` days, today included. */
  lastDays: (days: number) => DateRangePresetValue;
  /** The next `days` days, today included. */
  nextDays: (days: number) => DateRangePresetValue;
  thisWeek: DateRangePresetValue;
  lastWeek: DateRangePresetValue;
  thisMonth: DateRangePresetValue;
  lastMonth: DateRangePresetValue;
  thisQuarter: DateRangePresetValue;
  lastQuarter: DateRangePresetValue;
  thisYear: DateRangePresetValue;
  /** From January 1 to today. */
  yearToDate: DateRangePresetValue;
}>;
