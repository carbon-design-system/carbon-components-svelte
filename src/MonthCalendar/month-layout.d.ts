export interface MonthEntry<Item> {
  item: Item;
  /** The first and the last day, as a count of days in UTC. */
  firstDay: number;
  lastDay: number;
  /** Minutes from midnight, or `null` for a whole day. 1440 at the end of it. */
  startMinutes: number | null;
  endMinutes: number | null;
  /** Lasts for whole days or for several, so it's a bar and not a line. */
  bar: boolean;
}

export interface MonthDay {
  /** A count of days in UTC, so that no clock change moves one. */
  day: number;
  /** `"2027-03-08"` */
  iso: string;
  /** In the month before or after. */
  outside: boolean;
}

export interface MonthPart<Item> {
  entry: MonthEntry<Item>;
  /** The first and the last place in the week, 0 to 6. */
  from: number;
  to: number;
  /** Began in an earlier week. */
  before: boolean;
  /** Goes on in the next week. */
  after: boolean;
  lane: number;
}

export interface MonthWeek<Item> {
  /** What fits in the lanes. */
  parts: MonthPart<Item>[];
  /** How many don't fit, for each day. */
  more: number[];
  /** Everything of each day. */
  entries: MonthEntry<Item>[][];
}

export const MINUTE_MS: number;
export const DAY_MINUTES: number;

/**
 * A day and the minutes in it, in local time. A string without a time is a
 * whole day.
 */
export function readTime(value: string | Date): {
  day: number;
  minutes: number | null;
};

export function toIso(day: number): string;

/** The day in local time, at midnight. */
export function toLocalDate(day: number): Date;

/** The items in order of their lanes. One without a readable start is left out. */
export function toEntries<
  Item extends {
    start: string | Date;
    end?: string | Date | undefined;
    allDay?: boolean | undefined;
  },
>(items: ReadonlyArray<Item>): MonthEntry<Item>[];

/** The weeks of a month such as `"2027-03"`. */
export function weeksOf(month: string, firstDayOfWeek: number): MonthDay[][];

/** `"2027-03"` and 1 is `"2027-04"`. */
export function addMonths(month: string, count: number): string;

/**
 * Puts the entries of a week into lanes. One that began earlier comes first,
 * so a bar that goes on stays at the top.
 */
export function layoutWeek<Item>(
  entries: ReadonlyArray<MonthEntry<Item>>,
  days: ReadonlyArray<MonthDay>,
  maxItems: number,
): MonthWeek<Item>;
