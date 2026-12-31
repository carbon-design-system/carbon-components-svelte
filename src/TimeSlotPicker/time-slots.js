// @ts-check
import { fromZoned, zonedParts } from "../utils/zoned-time.js";

const DAY_MS = 86_400_000;
const DAYS_ON_SHOW = 42;
const NOON = 12;
const EVENING = 17;

/**
 * The day at `instant` in `timeZone`, as the local midnight that calendars
 * use for a day.
 *
 * @param {number | Date} instant
 * @param {string} timeZone
 */
export function dayOf(instant, timeZone) {
  const { year, month, day } = zonedParts(instant, timeZone);
  return new Date(year, month - 1, day);
}

/** @param {Date} day */
export function dayId(day) {
  return `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
}

/**
 * The times of each day in `timeZone`, by `dayId`, in order and each once.
 *
 * @param {ReadonlyArray<Date>} slots
 * @param {string} timeZone
 */
export function groupByDay(slots, timeZone) {
  /** @type {Map<string, Date[]>} */
  const days = new Map();
  const starts = [...new Set(slots.map(Number))].sort((a, b) => a - b);
  for (const start of starts) {
    const id = dayId(dayOf(start, timeZone));
    const times = days.get(id);
    if (times) times.push(new Date(start));
    else days.set(id, [new Date(start)]);
  }
  return days;
}

/**
 * The times of a day by its parts, without the empty ones.
 *
 * @param {ReadonlyArray<Date>} times
 * @param {string} timeZone
 */
export function groupByPart(times, timeZone) {
  /** @type {{ morning: Date[]; afternoon: Date[]; evening: Date[] }} */
  const parts = { morning: [], afternoon: [], evening: [] };
  for (const time of times) {
    const { hour } = zonedParts(time, timeZone);
    if (hour < NOON) parts.morning.push(time);
    else if (hour < EVENING) parts.afternoon.push(time);
    else parts.evening.push(time);
  }
  return /** @type {const} */ (["morning", "afternoon", "evening"])
    .map((id) => ({ id, times: parts[id] }))
    .filter((part) => part.times.length > 0);
}

/**
 * Whether the clock in `timeZone` shows this time twice, as in the night the
 * clocks go back.
 *
 * @param {Date} time
 * @param {string} timeZone
 */
export function isRepeated(time, timeZone) {
  const parts = zonedParts(time, timeZone);
  return (
    fromZoned(parts, timeZone, { disambiguation: "earlier" }) !==
    fromZoned(parts, timeZone, { disambiguation: "later" })
  );
}

/**
 * The days a calendar shows with `month`, from `start` up to `end`, and a day
 * more at each end, so they hold in every time zone.
 *
 * @param {Date} month
 * @param {number} firstDayOfWeek
 */
export function shownRange(month, firstDayOfWeek) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const lead = (new Date(year, index, 1).getDay() - firstDayOfWeek + 7) % 7;
  const first = Date.UTC(year, index, 1 - lead);
  return {
    start: new Date(first - DAY_MS),
    end: new Date(first + (DAYS_ON_SHOW + 1) * DAY_MS),
  };
}
