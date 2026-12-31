/**
 * The day at `instant` in `timeZone`, as the local midnight that calendars
 * use for a day.
 */
export function dayOf(instant: number | Date, timeZone: string): Date;

export function dayId(day: Date): string;

/** The times of each day in `timeZone`, by `dayId`, in order and each once. */
export function groupByDay(
  slots: ReadonlyArray<Date>,
  timeZone: string,
): Map<string, Date[]>;

/** The times of a day by its parts, without the empty ones. */
export function groupByPart(
  times: ReadonlyArray<Date>,
  timeZone: string,
): Array<{ id: "morning" | "afternoon" | "evening"; times: Date[] }>;

/**
 * Whether the clock in `timeZone` shows this time twice, as in the night the
 * clocks go back.
 */
export function isRepeated(time: Date, timeZone: string): boolean;

/**
 * The days a calendar shows with `month`, from `start` up to `end`, and a day
 * more at each end, so they hold in every time zone.
 */
export function shownRange(
  month: Date,
  firstDayOfWeek: number,
): { start: Date; end: Date };
