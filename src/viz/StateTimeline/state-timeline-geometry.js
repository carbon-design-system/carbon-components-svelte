// @ts-check
import { isMidnight } from "../utils/time-ticks.js";
import { toTime } from "../utils/time-value.js";

/**
 * A row per name, in the order the names come up, with its spans in percent
 * of the axis. A span that starts when it ends is an event, and stays.
 *
 * @template T
 * @param {ReadonlyArray<T>} data
 * @param {import("./state-timeline-geometry.d.ts").StateTimelineOptions<T>} options
 * @returns {import("./state-timeline-geometry.d.ts").StateTimeline<T>}
 */
export function buildStateTimeline(
  data,
  { row, state, start, end, domain, order = [], utc = false },
) {
  /** @type {Map<string, Array<{ state: string; from: number; to: number; datum: T; index: number }>>} */
  const byRow = new Map();
  /** @type {Set<string>} */
  const states = new Set();
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  let timed = false;
  data.forEach((datum, index) => {
    const from = toTime(start(datum, index), utc);
    const to = toTime(end(datum, index), utc);
    if (!(to >= from)) return;
    const key = String(row(datum, index));
    const kind = String(state(datum, index));
    states.add(kind);
    const spans = byRow.get(key) ?? [];
    byRow.set(key, spans);
    spans.push({ state: kind, from, to, datum, index });
    first = Math.min(first, from);
    last = Math.max(last, to);
    timed ||= !isMidnight(from, utc) || !isMidnight(to, utc);
  });

  const lo = domain ? toTime(domain[0], utc) : first;
  const hi = domain ? toTime(domain[1], utc) : last;
  const [d0, d1] = lo <= hi ? [lo, hi] : [0, 1];
  const length = Math.max(d1 - d0, 1);

  return {
    domain: [d0, d1],
    states: [...new Set([...order, ...states])].filter((key) =>
      states.has(key),
    ),
    timed,
    rows: [...byRow].map(([key, spans]) => ({
      key,
      spans: spans
        .filter(({ from, to }) =>
          from === to ? from >= d0 && from <= d1 : to > d0 && from < d1,
        )
        .sort((a, b) => a.from - b.from)
        .map(({ state: kind, from, to, datum, index }) => ({
          id: `${key}/${index}`,
          row: key,
          state: kind,
          from,
          to,
          duration: to - from,
          datum,
          index,
          start: ((Math.max(from, d0) - d0) / length) * 100,
          width: ((Math.min(to, d1) - Math.max(from, d0)) / length) * 100,
        })),
    })),
  };
}
