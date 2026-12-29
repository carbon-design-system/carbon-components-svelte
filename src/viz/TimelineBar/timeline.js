// @ts-check
import { dayOf } from "../../DataTable/column-filters.js";
import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";

/** @typedef {import("./timeline.d.ts").TimelineDate} TimelineDate */
/** @typedef {import("./timeline.d.ts").TimelineSpan} TimelineSpan */
/** @typedef {import("./timeline.d.ts").TimelineTick} TimelineTick */
/** @typedef {import("./timeline.d.ts").TimelineParts} TimelineParts */

const DAY_MS = 86_400_000;
/** Pixels for one day. */
const DAY_WIDTHS = { weeks: 7, months: 3, quarters: 1.1 };
/** Room after the last bar for its dates, in pixels. */
const TEXT_WIDTH = 208;
const MONDAY = 1;
/** Databases write no date as `0001-01-01` or `9999-12-31`. */
const MAX_DAYS = 50 * 366;

/** @type {WeakMap<TimelineSpan, { image: string; position: string }>} */
const lines = new WeakMap();

/**
 * Days since 1970, or `NaN` without a date. A `Date` counts on the reader's
 * day.
 * @param {TimelineDate | null | undefined} date
 * @returns {number}
 */
export function dayNumber(date) {
  if (date === null || date === undefined || date === "") return Number.NaN;
  if (date instanceof Date) {
    return (
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS
    );
  }
  return Date.parse(`${dayOf(date)}T00:00:00Z`) / DAY_MS;
}

/**
 * @param {TimelineDate | null | undefined} date
 * @param {number} today
 */
function dayNear(date, today) {
  const day = dayNumber(date);
  return Math.abs(day - today) > MAX_DAYS ? Number.NaN : day;
}

/** @param {number} day */
const toDate = (day) => new Date(day * DAY_MS);

/**
 * @param {number} year
 * @param {number} month - From 0, and past 11 in a later year
 */
const monthStart = (year, month) => Date.UTC(year, month) / DAY_MS;

/**
 * The days that an axis and its bars share: whole quarters around every date
 * and today, with room for the text after the last bar.
 * @param {Iterable<TimelineDate | null | undefined>} dates
 * @param {{ zoom?: "weeks" | "months" | "quarters"; today?: TimelineDate }} [options]
 * @returns {TimelineSpan}
 */
export function timelineSpan(
  dates,
  { zoom = "months", today: now = new Date() } = {},
) {
  const today = dayNumber(now);
  let first = today;
  let last = today;
  for (const date of dates) {
    const day = dayNear(date, today);
    if (day < first) first = day;
    if (day > last) last = day;
  }
  const dayWidth = DAY_WIDTHS[zoom];
  const start = toDate(first);
  const end = toDate(last);
  const from = monthStart(
    start.getUTCFullYear(),
    Math.floor(start.getUTCMonth() / 3) * 3,
  );
  let month = Math.floor(end.getUTCMonth() / 3) * 3 + 3;
  while (
    (monthStart(end.getUTCFullYear(), month) - last) * dayWidth <
    TEXT_WIDTH
  ) {
    month += 3;
  }
  const to = monthStart(end.getUTCFullYear(), month);
  return { zoom, from, to, today, width: Math.round((to - from) * dayWidth) };
}

/**
 * Where a day starts, as a percentage of the span.
 * @param {TimelineSpan} span
 * @param {number} day
 */
export const dayPercent = ({ from, to }, day) =>
  Number(((100 * (day - from)) / (to - from)).toFixed(3));

/**
 * The weeks, months or quarters of a span, and the months or years above.
 * @param {TimelineSpan} span
 * @param {string} [locale]
 * @returns {{ units: TimelineTick[]; groups: TimelineTick[] }}
 */
export function timelineTicks({ zoom, from, to }, locale) {
  const start = toDate(from);
  const year = start.getUTCFullYear();
  /**
   * @param {Intl.DateTimeFormatOptions} options
   * @returns {(day: number) => string}
   */
  const write = (options) => {
    const formatter = getDateTimeFormatter(locale, {
      ...options,
      timeZone: "UTC",
    });
    return (day) => formatter.format(toDate(day));
  };

  /**
   * @param {number} month
   * @param {number} step
   * @param {(day: number) => string} text
   */
  function months(month, step, text) {
    /** @type {TimelineTick[]} */
    const ticks = [];
    for (let at = month; monthStart(year, at) < to; at += step) {
      const day = Math.max(from, monthStart(year, at));
      const end = Math.min(to, monthStart(year, at + step));
      ticks.push({ day, days: end - day, text: text(day) });
    }
    return ticks;
  }

  if (zoom === "weeks") {
    const text = write({ day: "numeric" });
    /** @type {TimelineTick[]} */
    const units = [];
    const monday = from + ((7 + MONDAY - start.getUTCDay()) % 7);
    for (let day = monday; day < to; day += 7) {
      units.push({ day, days: Math.min(7, to - day), text: text(day) });
    }
    return {
      units,
      groups: months(
        start.getUTCMonth(),
        1,
        write({ month: "long", year: "numeric" }),
      ),
    };
  }
  return {
    units:
      zoom === "months"
        ? months(start.getUTCMonth(), 1, write({ month: "short" }))
        : months(start.getUTCMonth(), 3, (day) =>
            String(Math.floor(toDate(day).getUTCMonth() / 3) + 1),
          ),
    groups: months(0, 12, write({ year: "numeric" })),
  };
}

/**
 * The lines of today and of the units, as background layers of each bar, so
 * that they add no elements.
 * @param {TimelineSpan} span
 * @returns {{ image: string; position: string }}
 */
export function timelineLines(span) {
  let known = lines.get(span);
  if (!known) {
    const days = timelineTicks(span, "en-US")
      .units.map(({ day }) => day)
      .filter((day) => day > span.from);
    known = {
      image: [
        "var(--bx-viz-today)",
        ...days.map(() => "var(--bx-viz-line)"),
      ].join(", "),
      // A background's percentage leaves out its own pixel.
      position: [span.today + 0.5, ...days]
        .map((day) => dayPercent(span, day))
        .map(
          (at) =>
            `var(--bx-viz-side) calc(${at}% + ${at.toFixed(0)}px / 100) top`,
        )
        .join(", "),
    };
    lines.set(span, known);
  }
  return known;
}

/**
 * What the bar of a row looks like, in days. `to` is the end of the last day.
 * @param {{ start?: TimelineDate | null; end?: TimelineDate | null; done?: boolean; today: number }} row
 * @returns {TimelineParts}
 */
export function timelineParts({ start, end, done = false, today }) {
  const from = dayNear(start, today);
  const last = dayNear(end, today);
  if (Number.isNaN(from)) return { kind: "none", from: today, to: today + 1 };
  if (Number.isNaN(last)) {
    return { kind: "open", from, to: Math.max(today, from + 1) };
  }
  const to = last + 1;
  const late = done ? 0 : today - last;
  if (late > 0) return { kind: "late", from, to, late };
  if (from === last) return { kind: "point", from, to };
  if (done) return { kind: "done", from, to };
  return { kind: from > today ? "planned" : "active", from, to };
}
