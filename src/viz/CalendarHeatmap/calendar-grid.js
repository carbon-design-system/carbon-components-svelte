// @ts-check
import { toTime } from "../utils/time-value.js";

const DAY = 86_400_000;

/**
 * The days of a year, a column per week. Rows of the same day are summed.
 * Days are counted in UTC, where each has 24 hours.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./calendar-grid.d.ts").CalendarGridOptions<T>} options
 * @returns {import("./calendar-grid.d.ts").CalendarGrid<T>}
 */
export function buildCalendarGrid(
  rows,
  { date, value, weekStart = 0, utc = false, ...options },
) {
  /** @type {Map<number, { value: number; rows: T[] }>} */
  const byDay = new Map();
  let latest = Number.NEGATIVE_INFINITY;
  rows.forEach((row, index) => {
    const amount = value(row, index);
    const time = toDay(toTime(date(row, index), utc), utc);
    if (typeof amount !== "number" || !Number.isFinite(amount + time)) return;
    latest = Math.max(latest, time);
    const entry = byDay.get(time) ?? { value: 0, rows: [] };
    byDay.set(time, entry);
    entry.value += amount;
    entry.rows.push(row);
  });

  const year =
    options.year ??
    new Date(
      Number.isFinite(latest) ? latest : toDay(Date.now(), utc),
    ).getUTCFullYear();
  const first = Date.UTC(year, 0, 1);
  const length = (Date.UTC(year + 1, 0, 1) - first) / DAY;
  const offset = (new Date(first).getUTCDay() - weekStart + 7) % 7;
  const weeks = Math.ceil((offset + length) / 7);

  const days = Array.from({ length }, (_, i) => {
    const time = first + i * DAY;
    return {
      day: new Date(time).toISOString().slice(0, 10),
      time,
      value: null,
      rows: [],
      ...byDay.get(time),
    };
  });
  const filled = days.filter((day) => day.value !== null);
  const values = filled.map((day) => Number(day.value));
  const starts = Array.from({ length: 12 }, (_, month) => {
    const time = Date.UTC(year, month, 1);
    return {
      time,
      week: Math.floor((offset + (time - first) / DAY) / 7),
    };
  });

  return {
    year,
    weeks,
    filled,
    extent:
      values.length > 0 ? [Math.min(...values), Math.max(...values)] : [0, 0],
    months: starts.map(({ time, week }, i) => ({
      time,
      weeks: (starts[i + 1]?.week ?? weeks) - week,
    })),
    weekdays: Array.from({ length: 7 }, (_, row) => ({
      weekday: (weekStart + row) % 7,
      days: Array.from(
        { length: weeks },
        (_, week) => days[week * 7 + row - offset] ?? null,
      ),
    })),
  };
}

/**
 * The day a moment falls on, as its midnight in UTC.
 * @param {number} time
 * @param {boolean} utc
 */
function toDay(time, utc) {
  const at = new Date(time);
  return utc
    ? Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())
    : Date.UTC(at.getFullYear(), at.getMonth(), at.getDate());
}
