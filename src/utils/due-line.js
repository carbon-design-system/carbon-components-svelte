// @ts-check
import { readable } from "svelte/store";
import { getDateTimeFormatter } from "./intl-formatter-cache.js";
import { subscribeRelativeTimeTick } from "./relative-time-timer-pool.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The least space between two labels of a `DueScale`, in pixels. */
const LABEL_GAP = 8;

/**
 * The current time, set again at the start of every minute. Every `DueLine`
 * and `DueScale` reads this one, so the lines of a table move together.
 */
export const minuteClock = readable(Date.now(), (set) => {
  function update() {
    set(Date.now());
  }
  update();
  if (typeof window === "undefined") return;
  return subscribeRelativeTimeTick(
    (now) => (Math.floor(now / MINUTE) + 1) * MINUTE,
    update,
  );
});

/**
 * Where a time is between `from` and `to`, from 0 to 1.
 * @param {number} time
 * @param {number} from
 * @param {number} to
 */
export function timeShare(time, from, to) {
  if (!(to > from)) return 0;
  return Math.min(Math.max((time - from) / (to - from), 0), 1);
}

/**
 * The parts of a `DueLine`. Times are epoch milliseconds, `NaN` when unset,
 * and the result is in shares of the line from 0 to 1.
 *
 * @param {import("./due-line.js").DueTimes} times
 * @returns {import("./due-line.js").DueLineParts}
 */
export function getDueLine({
  from,
  to,
  now,
  since,
  due,
  settledAt,
  soon,
  urgent,
}) {
  /** @param {number} time */
  const at = (time) => timeShare(time, from, to);
  const isSettled = !Number.isNaN(settledAt);
  const waitedUntil = isSettled ? settledAt : due < now && !urgent ? due : now;
  const waited =
    at(since) < at(waitedUntil)
      ? { start: at(since), end: at(waitedUntil) }
      : undefined;

  if (isSettled) return { waited, settled: at(settledAt) };
  if (urgent) {
    return { waited, left: { kind: "urgent", start: at(now), end: at(now) } };
  }
  if (Number.isNaN(due)) return { waited };
  if (due <= now) {
    return { waited, left: { kind: "overdue", start: at(due), end: at(now) } };
  }
  const start = Math.min(at(since > now ? since : now), at(due));
  const kind =
    due - now <= soon * MINUTE ? "soon" : due > to ? "later" : "ahead";
  return { waited, left: { kind, start, end: at(due) } };
}

/** No scale has room for the hours of a year, which take seconds to draw. */
const MAX_SPAN = 366 * 24 * HOUR;

/**
 * Every full hour between two times, on the clock of a time zone. None when
 * they are more than a year apart.
 * @param {number} from
 * @param {number} to
 * @param {string} [timeZone]
 * @returns {number[]}
 */
export function getFullHours(from, to, timeZone) {
  if (!(to > from) || to - from > MAX_SPAN) return [];
  const minute = Number(
    getDateTimeFormatter("en-US", { minute: "numeric", timeZone }).format(from),
  );
  const hours = [];
  let hour = Math.floor(from / MINUTE) * MINUTE - minute * MINUTE;
  if (hour < from) hour += HOUR;
  for (; hour <= to; hour += HOUR) hours.push(hour);
  return hours;
}

/**
 * Which hours of a `DueScale` have room for their label. The label of `now`
 * always shows, moved in from the edge. An hour is left out when its label
 * would touch that one, the hour before it, or the edge.
 *
 * @param {{
 *   width: number,
 *   hourWidth: number,
 *   nowWidth: number,
 *   hours: ReadonlyArray<number>,
 *   now: number,
 * }} labels - Widths in pixels, and times as shares from 0 to 1.
 * @returns {{ now: number, shown: Set<number> }} The share `now` stands at,
 * and the indexes of the hours that show.
 */
export function fitHours({ width, hourWidth, nowWidth, hours, now }) {
  /** @type {Set<number>} */
  const shown = new Set();
  if (!(width > 0)) return { now, shown };
  const center = Math.max(
    Math.min(now * width, width - nowWidth / 2),
    nowWidth / 2,
  );
  let previous = Number.NEGATIVE_INFINITY;
  for (const [index, hour] of hours.entries()) {
    const x = hour * width;
    if (x < hourWidth / 2 || x > width - hourWidth / 2) continue;
    if (Math.abs(x - center) < (hourWidth + nowWidth) / 2 + LABEL_GAP) continue;
    if (x - previous < hourWidth + LABEL_GAP) continue;
    shown.add(index);
    previous = x;
  }
  return { now: center / width, shown };
}
