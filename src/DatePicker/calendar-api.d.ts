import type { CalendarInstance } from "./calendar.js";

/** What `bind:calendar` exposes. */
export interface DatePickerCalendar {
  open(): void;
  close(): void;
  /**
   * Empties the field, both of them in a range, also of a typed text that
   * isn't in `value`. Fires no `change`.
   */
  clear(): void;
  /** Moves the view to the month that holds `date`. */
  showMonth(date: Date): void;
  /** Opens the calendar if needed and focuses the day for `date`. */
  focusDate(date: Date): void;
  readonly isOpen: boolean;
  /** The first day of the month on show (the first, with two months). */
  readonly view: Date;
  /** Copies, in selection order (range: start, then end). */
  readonly selectedDates: ReadonlyArray<Date>;
}

export function createCalendarApi(
  engine: CalendarInstance,
  clear: () => void,
): DatePickerCalendar;
