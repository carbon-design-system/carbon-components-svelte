import type { CalendarLocale } from "./calendar-dates.js";
import type { ParseTextContext } from "./natural-date.js";
import type { TypedDate } from "./typed-date.js";

export type CalendarMode =
  "single" | "multiple" | "range" | "week" | "month" | "quarter" | "year";

/** Typed text that stays in its field, because it can't be picked. */
export interface UnreadText {
  text: string;
  /** Set for a date that can't be picked. */
  closed?:
    | { min: Date | undefined; max: Date | undefined }
    | { reason: string | undefined; next: Date | undefined };
  /** A date the calendar doesn't have, such as February 30. */
  missing?: boolean;
  /** The text is being corrected, so its error is hidden. */
  hidden?: boolean;
}

/** Why the calendar closed, when it was not a pick. */
export type CalendarCloseReason =
  "escape-key" | "outside-click" | "programmatic";

export type CalendarHook = (
  instance: CalendarInstance,
  reason?: CalendarCloseReason,
) => void;

export type CalendarHookName =
  | "onChange"
  | "onClose"
  | "onDestroy"
  | "onMonthChange"
  | "onOpen"
  | "onReady"
  | "onYearChange";

export type DateRule =
  | string
  | number
  | Date
  | { from: string | Date; to: string | Date; reason?: string }
  | { match: string | Date | ((date: Date) => boolean); reason?: string }
  | ((date: Date) => boolean);

export interface DayNote {
  text: string;
  kind?: "warning";
}

export interface CalendarOptions extends Partial<
  Record<CalendarHookName, CalendarHook>
> {
  allowInput?: boolean;
  allowInvalidPreload?: boolean;
  altFormat?: string;
  altInput?: boolean;
  animate?: boolean;
  appendTo?: HTMLElement;
  ariaDateFormat?: string;
  clickOpens?: boolean;
  closeOnSelect?: boolean;
  conjunction?: string;
  dateFormat?: string;
  defaultDate?: string | number | Date | Array<string | number | Date>;
  disable?: DateRule[];
  enable?: DateRule[];
  errorHandler?: (error: Error) => void;
  formatDate?: (date: Date, format: string, locale: CalendarLocale) => string;
  /** Text added to a day's label for screen readers; marks the day. */
  dayDescription?: (date: Date) => string | undefined;
  /** Text added to a day's label, with a mark in the day's corner. */
  dayNote?: (date: Date) => string | DayNote | undefined;
  /** Extra class(es) for a day cell. */
  dayClass?: (date: Date) => string | undefined;
  /**
   * First day of the week, 0 (Sunday) to 6 (Saturday). Overrides the
   * locale's own.
   */
  firstDayOfWeek?: number;
  getWeek?: (date: Date) => number;
  ignoredFocusElements?: HTMLElement[];
  /**
   * Keeps the calendar on screen but ignores clicks and keys in it, other
   * than Tab, and marks it `aria-disabled`. For an inline calendar whose
   * field is read-only or disabled.
   */
  inert?: boolean;
  inline?: boolean;
  /**
   * Blocks a day from being picked or focused with the keyboard without
   * disabling it as a value, so typed and programmatic dates are not
   * checked against it.
   */
  /**
   * Build the header and grid on first open instead of at creation, unless
   * the calendar is inline.
   */
  lazy?: boolean;
  isDayBlocked?: (date: Date, instance: CalendarInstance) => boolean;
  locale?: string | Partial<CalendarLocale>;
  maxDate?: string | number | Date;
  minDate?: string | number | Date;
  mode?: CalendarMode;
  /** The heading is a button that opens twelve months, then twelve years. */
  monthSelect?: boolean;
  nextArrow?: string;
  /** The date the calendar treats as today. Defaults to the current date. */
  now?: string | number | Date;
  /** Called with the first day of the first month, when the header changes. */
  onNavigate?: (month: Date) => void;
  /**
   * Reports a field's typed text that can't be picked, and `undefined` once
   * that no longer applies.
   */
  onUnread?: (input: HTMLInputElement, unread: UnreadText | undefined) => void;
  parseDate?: (value: string, format: string) => Date | undefined;
  /** Asked last, for typed text that nothing else reads. */
  parseText?: (text: string, context: ParseTextContext) => Date | undefined;
  /**
   * `"auto"`, `"above"` or `"below"`, then an optional `"start"`,
   * `"center"` or `"end"` (or physical `"left"`/`"right"`), or a function
   * that places the calendar.
   */
  position?:
    | string
    | ((instance: CalendarInstance, customElement?: HTMLElement) => void);
  positionElement?: HTMLElement;
  prevArrow?: string;
  /** Label of the previous month (year, decade) button. */
  prevLabel?: string;
  /** Label of the next month (year, decade) button. */
  nextLabel?: string;
  /**
   * Read on each ArrowLeft/ArrowRight and each placement. When it returns
   * `true`, ArrowLeft moves to the next day (month, year) and the calendar
   * opens at the anchor's right edge. Defaults to the calendar's computed
   * direction.
   */
  rtl?: () => boolean;
  secondInput?: HTMLInputElement;
  shorthandCurrentMonth?: boolean;
  showMonths?: number;
  static?: boolean;
  weekNumbers?: boolean;
}

/** A day or grid cell, stamped with the date it shows. */
export type DayElement = HTMLElement & { dateObj: Date };

export interface CalendarInstance {
  config: Required<
    Pick<CalendarOptions, "dateFormat" | "conjunction" | "ignoredFocusElements">
  > &
    CalendarOptions & {
      minDate?: Date;
      maxDate?: Date;
      /** The mode asked for. Grid and week modes run `mode` as `"single"`. */
      pickerMode: CalendarMode;
      _enable?: unknown;
      _disable: unknown[];
    };
  l10n: CalendarLocale;
  input: HTMLInputElement;
  altInput?: HTMLInputElement;
  _input: HTMLInputElement;
  _positionElement: HTMLElement;
  calendarContainer: HTMLElement;
  selectedDateElem?: HTMLElement;
  todayDateElem?: HTMLElement;
  selectedDates: Date[];
  /** A range's start and end. `selectedDates` can hold only the end. */
  rangeEnds(): [start: Date | undefined, end: Date | undefined];
  /**
   * The text of a field whose typed text can't be picked, `undefined` for a
   * field that shows its date.
   */
  unreadText(input: HTMLInputElement): string | undefined;
  /** What `value` has for that text: nothing for a date. */
  unreadValue(input: HTMLInputElement): string | undefined;
  /** What a text typed in `input` would be read as. */
  readTyped(text: string, input: HTMLInputElement): TypedDate;
  /**
   * Applies what was typed in a field, if it differs from what the field
   * held. Text that isn't a date stays, and `onUnread` reports it.
   */
  commitIfEdited(input: HTMLInputElement): void;
  currentYear: number;
  currentMonth: number;
  isOpen: boolean;
  open(event?: Event, positionElement?: HTMLElement): void;
  close(reason?: CalendarCloseReason): void;
  toggle(event?: Event): void;
  clear(triggerChangeEvent?: boolean, toInitial?: boolean): void;
  destroy(): void;
  redraw(): void;
  set(option: string | CalendarOptions, value?: unknown): void;
  setDate(date: unknown, triggerChange?: boolean, format?: string): void;
  jumpToDate(date?: unknown, triggerChange?: boolean): void;
  changeMonth(value: number, isOffset?: boolean): void;
  changeYear(year: number): void;
  isEnabled(date: Date | string | number, timeless?: boolean): boolean;
  /** What `dayNote` says about `date`. */
  noteOf(date: Date): undefined | DayNote;
  /**
   * Why a rule disables `date`, and the days a `{ from, to }` rule covers.
   * `undefined` when no rule gives a reason.
   */
  closedBy(date: Date): undefined | { reason: string; from?: Date; to?: Date };
  parseDate(
    value: unknown,
    format?: string,
    timeless?: boolean,
  ): Date | undefined;
  formatDate(date: Date, format: string): string;
  now: Date;
}

/**
 * The step ArrowLeft (37) or ArrowRight (39) takes through the cells: `1`
 * to the next cell, `-1` to the previous one, `0` for any other key code.
 */
export function inlineStep(code: number, rtl: boolean): -1 | 0 | 1;

/**
 * Builds a calendar on `element`. Returns `null` when the engine cannot be
 * created.
 */
export function createCalendarEngine(
  element: HTMLInputElement,
  config?: CalendarOptions,
): CalendarInstance | null;
