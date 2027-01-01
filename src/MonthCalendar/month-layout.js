// @ts-check
import { DAY_MS } from "../DatePicker/calendar-dates.js";

export const MINUTE_MS = 60_000;
export const DAY_MINUTES = 1440;

const WHOLE_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** @param {string | Date} value */
export function readTime(value) {
  if (typeof value === "string" && WHOLE_DAY.test(value)) {
    return { day: Date.parse(value) / DAY_MS, minutes: null };
  }
  const date = new Date(value);
  return {
    day: Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
    minutes: date.getHours() * 60 + date.getMinutes(),
  };
}

/** @param {number} day */
export function toIso(day) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** @param {number} day */
export function toLocalDate(day) {
  const date = new Date(day * DAY_MS);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * @template {{ start: string | Date; end?: string | Date; allDay?: boolean }} Item
 * @param {Item} item
 * @returns {import("./month-layout.d.ts").MonthEntry<Item>}
 */
function toEntry(item) {
  const start = readTime(item.start);
  const end = item.end == null ? start : readTime(item.end);
  const startMinutes = item.allDay ? null : start.minutes;
  let endMinutes = item.allDay ? null : end.minutes;
  let lastDay = end.day;
  // Midnight is the end of the day before, not a minute of the next one.
  if (endMinutes === 0 && lastDay > start.day) {
    endMinutes = DAY_MINUTES;
    lastDay -= 1;
  }
  const isAfterStart =
    lastDay > start.day ||
    (lastDay === start.day &&
      (endMinutes ?? DAY_MINUTES) >= (startMinutes ?? 0));
  if (!isAfterStart) {
    endMinutes = startMinutes;
    lastDay = start.day;
  }
  return {
    item,
    firstDay: start.day,
    lastDay,
    startMinutes,
    endMinutes,
    bar: startMinutes === null || lastDay > start.day,
  };
}

/**
 * @template {{ start: string | Date; end?: string | Date; allDay?: boolean }} Item
 * @param {ReadonlyArray<Item>} items
 */
export function toEntries(items) {
  return items
    .map(toEntry)
    .filter(({ firstDay }) => !Number.isNaN(firstDay))
    .sort(
      (a, b) =>
        Number(b.bar) - Number(a.bar) ||
        a.firstDay - b.firstDay ||
        b.lastDay - a.lastDay ||
        (a.startMinutes ?? 0) - (b.startMinutes ?? 0),
    );
}

/**
 * @param {string} month
 * @param {number} firstDayOfWeek
 */
export function weeksOf(month, firstDayOfWeek) {
  const first = Date.parse(`${month}-01`) / DAY_MS;
  const next = Date.parse(`${addMonths(month, 1)}-01`) / DAY_MS;
  const weekday = new Date(first * DAY_MS).getUTCDay();
  const from = first - ((weekday - firstDayOfWeek + 7) % 7);
  return Array.from({ length: Math.ceil((next - from) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => {
      const day = from + week * 7 + index;
      return { day, iso: toIso(day), outside: day < first || day >= next };
    }),
  );
}

/**
 * @param {string} month
 * @param {number} count
 */
export function addMonths(month, count) {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/**
 * @template Item
 * @param {ReadonlyArray<import("./month-layout.d.ts").MonthEntry<Item>>} entries
 * @param {ReadonlyArray<import("./month-layout.d.ts").MonthDay>} days
 * @param {number} maxItems
 * @returns {import("./month-layout.d.ts").MonthWeek<Item>}
 */
export function layoutWeek(entries, days, maxItems) {
  const first = days[0].day;
  const last = days[days.length - 1].day;
  /** @type {boolean[][]} */
  const lanes = [];
  const parts = entries
    .filter(({ firstDay, lastDay }) => firstDay <= last && lastDay >= first)
    .map((entry) => {
      const from = Math.max(entry.firstDay, first) - first;
      const to = Math.min(entry.lastDay, last) - first;
      let lane = 0;
      while (lanes[lane]?.slice(from, to + 1).includes(true)) lane += 1;
      lanes[lane] ??= days.map(() => false);
      lanes[lane].fill(true, from, to + 1);
      return {
        entry,
        from,
        to,
        before: entry.firstDay < first,
        after: entry.lastDay > last,
        lane,
      };
    });

  // "2 more" takes the last lane of its day, and what it hides there can
  // reach into other days, which then need one too.
  const hidden = new Set(parts.filter(({ lane }) => lane >= maxItems));
  for (let size = -1; size !== hidden.size;) {
    size = hidden.size;
    for (const part of parts) {
      if (part.lane !== maxItems - 1) continue;
      for (const other of hidden) {
        if (other.from <= part.to && other.to >= part.from) {
          hidden.add(part);
          break;
        }
      }
    }
  }

  const inDay = (/** @type {number} */ index) =>
    parts.filter(({ from, to }) => from <= index && to >= index);
  return {
    parts: parts.filter((part) => !hidden.has(part)),
    more: days.map(
      (_, index) => inDay(index).filter((part) => hidden.has(part)).length,
    ),
    entries: days.map((_, index) => inDay(index).map(({ entry }) => entry)),
  };
}
