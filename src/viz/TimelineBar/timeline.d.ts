/** A `Date` on the reader's day, or an ISO date such as `2026-06-17`. */
export type TimelineDate = Date | string;

/** The days that an axis and its bars share. */
export interface TimelineSpan {
  zoom: "weeks" | "months" | "quarters";
  /** The first day, in days since 1970. */
  from: number;
  /** The day after the last one. */
  to: number;
  today: number;
  /** Room for the axis, in pixels, for the `width` of the column. */
  width: number;
}

export interface TimelineTick {
  day: number;
  /** How many days it has inside the span. */
  days: number;
  text: string;
}

export interface TimelineParts {
  kind: "none" | "open" | "late" | "point" | "done" | "planned" | "active";
  from: number;
  to: number;
  /** Days after the planned end. */
  late?: number;
}

/** Days since 1970, or `NaN` without a date. */
export function dayNumber(date: TimelineDate | null | undefined): number;

/**
 * The days that an axis and its bars share: whole quarters around every date
 * and today, with room for the text after the last bar.
 * @example
 * ```js
 * const span = timelineSpan(rows.flatMap((row) => [row.start, row.end]));
 * const headers = [{ key: "schedule", value: "Schedule", width: `${span.width}px` }];
 * ```
 */
export function timelineSpan(
  dates: Iterable<TimelineDate | null | undefined>,
  options?: {
    /** What each line of the axis is. @default "months" */
    zoom?: "weeks" | "months" | "quarters";
    /** @default new Date() */
    today?: TimelineDate;
  },
): TimelineSpan;

/** Where a day starts, as a percentage of the span. */
export function dayPercent(span: TimelineSpan, day: number): number;

/** The weeks, months or quarters of a span, and the months or years above. */
export function timelineTicks(
  span: TimelineSpan,
  locale?: string,
): { units: TimelineTick[]; groups: TimelineTick[] };

/** The lines of today and of the units, as background layers. */
export function timelineLines(span: TimelineSpan): {
  image: string;
  position: string;
};

/** What the bar of a row looks like, in days. */
export function timelineParts(row: {
  start?: TimelineDate | null;
  end?: TimelineDate | null;
  done?: boolean;
  today: number;
}): TimelineParts;
