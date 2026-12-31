// @ts-check
import { labelWidth } from "../Chart/label-layout.js";
import { isMidnight, midnight } from "./time-ticks.js";
import { isDayOnly, toTime } from "./time-value.js";

/**
 * @param {ReadonlyArray<import("./closed-time.d.ts").ClosedTime>} closed
 * @param {readonly [number, number]} domain
 * @param {boolean} [utc]
 */
export function closedBands(closed, [first, end], utc) {
  /** @param {number} ms */
  const share = (ms) =>
    (100 * (Math.max(first, Math.min(end, ms)) - first)) / (end - first);
  return closed.flatMap(({ from: start, to, label = "" }, index) => {
    const from = toTime(start, utc);
    const last = toTime(to, utc);
    // 23:30 to midnight is half an hour, and Saturday to Sunday two days.
    const isDays =
      isDayOnly(to) || (isMidnight(from, utc) && isMidnight(last, utc));
    const left = share(from);
    const until = isDays ? midnight(last, 1, utc) : last;
    const size = share(until) - left;
    return size > 0
      ? [
          {
            key: `${index} ${label}`,
            label,
            from,
            last: isDays ? until - 1 : until,
            left,
            size,
          },
        ]
      : [];
  });
}

/**
 * @param {import("./closed-time.d.ts").ClosedBand} band
 * @param {number} width
 * @param {readonly [number, number] | null} taken
 */
export function hasRoomForName({ label, left, size }, width, taken) {
  const start = (left / 100) * width;
  const end = start + (size / 100) * width;
  if (!label || end - start < labelWidth(label) + 8) return false;
  return !taken || taken[1] <= start || taken[0] >= end;
}
