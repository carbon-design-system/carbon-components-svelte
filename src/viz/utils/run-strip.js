// @ts-check
import { toTime } from "./time-value.js";

/**
 * @template {{ start: import("./run-strip.d.ts").RunStripTime; end?: import("./run-strip.d.ts").RunStripTime | null }} Item
 * @param {ReadonlyArray<Item>} items
 * @param {{ from: number; to: number; now: number; utc: boolean }} time
 * @returns {import("./run-strip.d.ts").RunStripPart<Item>[]}
 */
function placeItems(items, { from, to, now, utc }) {
  const pct = (/** @type {number} */ time) =>
    ((time - from) / (to - from)) * 100;

  return items
    .flatMap((item, id) => {
      const start = toTime(item.start, utc);
      const end = item.end == null ? null : toTime(item.end, utc);
      const until = Math.max(start, end ?? now);
      // Written so that a time that can't be read is left out.
      if (!(start < to && until >= from)) return [];
      const left = Math.max(start, from);
      const right = Math.min(until, to);
      return [
        { id, item, start, end, pct: pct(left), size: pct(right) - pct(left) },
      ];
    })
    .sort((a, b) => a.start - b.start);
}

/**
 * @param {import("./run-strip.d.ts").RunStripInput} input
 * @returns {import("./run-strip.d.ts").RunStripLayout}
 */
export function layoutRunStrip({
  domain = [Number.NaN, Number.NaN],
  runs = [],
  waits = [],
  now,
  utc = false,
}) {
  const [from, to] = domain.map((time) => toTime(time, utc));
  if (!(from < to)) return { runs: [], waits: [], nowPct: null };

  const at = toTime(now, utc);
  const time = { from, to, now: Number.isNaN(at) ? to : at, utc };
  return {
    runs: placeItems(runs, time),
    waits: placeItems(waits, time),
    nowPct: at >= from && at <= to ? ((at - from) / (to - from)) * 100 : null,
  };
}
