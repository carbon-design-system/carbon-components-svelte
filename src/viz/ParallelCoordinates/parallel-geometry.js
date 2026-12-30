// @ts-check
import { scaleLinear } from "../utils/scale-linear.js";
import { niceDomain, tickStep } from "../utils/ticks.js";

/** Between the texts of two axes. */
const GAP = 12;
/** How far a line can be from the pointer. */
const REACH = 12;
/** How many values a brush can stop at, about. */
const STOPS = 100;

/** @param {unknown} value */
function toNumber(value) {
  return value === null || value === undefined || value === ""
    ? Number.NaN
    : Number(value);
}

/** @param {readonly [number, number]} range */
const sorted = ([a, b]) =>
  /** @type {const} */ ([Math.min(a, b), Math.max(a, b)]);

/**
 * The dimensions with the values of the rows.
 *
 * @param {ReadonlyArray<unknown>} rows
 * @param {ReadonlyArray<string | import("./parallel-geometry.d.ts").ParallelDimension>} dimensions
 * @returns {import("./parallel-geometry.d.ts").ParallelMeasure[]}
 */
export function readMeasures(rows, dimensions) {
  return dimensions.map((dimension) => {
    const { key, label, domain, format } =
      typeof dimension === "string" ? { key: dimension } : dimension;
    const values = rows.map((row) =>
      toNumber(/** @type {Record<string, unknown>} */ (row)[key]),
    );
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (const value of values) {
      if (!Number.isFinite(value)) continue;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    return {
      key,
      label: label ?? key,
      domain: domain ?? (low <= high ? niceDomain(low, high, 4) : [0, 1]),
      format,
      values,
    };
  });
}

/**
 * How wide the axes have to be so that no text is over another. The first
 * and the last text stay inside, the others stand in the middle.
 * @param {ReadonlyArray<number>} widths
 */
export function leastWidth(widths) {
  const last = widths.length - 1;
  const half = (/** @type {number} */ i) =>
    i === 0 || i === last ? widths[i] : widths[i] / 2;
  let gap = 0;
  for (let i = 0; i < last; i++)
    gap = Math.max(gap, half(i) + GAP + half(i + 1));
  return Math.ceil(gap * last);
}

/**
 * Axes at the same distance, the first and the last at the edges.
 *
 * @param {ReadonlyArray<{ domain: readonly [number, number] }>} measures
 * @param {{ width: number; top: number; bottom: number }} box
 * @returns {import("./parallel-geometry.d.ts").ParallelAxis[]}
 */
export function layoutAxes(measures, { width, top, bottom }) {
  const last = measures.length - 1;
  return measures.map(({ domain }, i) => ({
    // Half a pixel in, so the line is on whole ones.
    x: last > 0 ? 0.5 + ((width - 1) * i) / last : width / 2,
    scale: scaleLinear({ domain, range: [bottom, top] }),
  }));
}

/**
 * A row as a point on each axis, or `null`. A value past the end of its axis
 * is at that end.
 *
 * @param {ReadonlyArray<import("./parallel-geometry.d.ts").ParallelMeasure>} measures
 * @param {ReadonlyArray<import("./parallel-geometry.d.ts").ParallelAxis>} axes
 * @param {number} row
 */
export function rowPoints(measures, axes, row) {
  return measures.map(({ values, domain }, i) => {
    if (!Number.isFinite(values[row])) return null;
    const [low, high] = sorted(domain);
    const { x, scale } = axes[i];
    return { x, y: scale.map(Math.min(Math.max(values[row], low), high)) };
  });
}

/**
 * The points of a row with no line to another, since the values on both sides
 * are missing.
 * @param {ReadonlyArray<{ x: number; y: number } | null>} points
 */
export function lonePoints(points) {
  return points.flatMap((point, i) =>
    point && !points[i - 1] && !points[i + 1] ? [point] : [],
  );
}

/**
 * Whether the values of a row are in every range. A range up to the end of
 * its axis has the values past it too, which are drawn there.
 *
 * @param {ReadonlyArray<import("./parallel-geometry.d.ts").ParallelMeasure>} measures
 * @param {import("./parallel-geometry.d.ts").ParallelBrushes} brushes
 * @param {number} row
 */
export function isInside(measures, brushes, row) {
  return measures.every(({ key, values, domain }) => {
    if (!brushes[key]) return true;
    const [low, high] = sorted(brushes[key]);
    const [least, most] = sorted(domain);
    const value = Math.min(Math.max(values[row], least), most);
    return value >= low && value <= high;
  });
}

/**
 * The distance between two values that a brush can stop at.
 * @param {readonly [number, number]} domain
 */
export function brushStep(domain) {
  return tickStep(domain[0], domain[1], STOPS) || 1;
}

/**
 * A range with one end at `value`, or `null` for the whole axis. The other
 * end goes along when it is passed.
 *
 * @param {readonly [number, number]} domain
 * @param {readonly [number, number] | undefined} range
 * @param {0 | 1} end
 * @param {number} value
 * @returns {[number, number] | null}
 */
export function moveEnd(domain, range, end, value) {
  const [least, most] = sorted(domain);
  const step = brushStep(domain);
  // Through the inverse of a fraction, which has no error of its own.
  const whole =
    step < 1
      ? Math.round(value * Math.round(1 / step)) / Math.round(1 / step)
      : Math.round(value / step) * step;
  const to = Math.min(Math.max(whole, least), most);
  const [low, high] = range ? sorted(range) : [least, most];
  /** @type {[number, number]} */
  const next = end === 0 ? [to, Math.max(to, high)] : [Math.min(to, low), to];
  return next[0] <= least && next[1] >= most ? null : next;
}

/**
 * The line nearest to a point, or -1 with none within reach.
 *
 * @param {ReadonlyArray<ReadonlyArray<{ x: number; y: number } | null>>} lines Each with a point per axis.
 * @param {ReadonlyArray<{ x: number }>} axes
 * @param {number} x
 * @param {number} y
 */
export function nearestLine(lines, axes, x, y) {
  const last = axes.length - 1;
  let from = 0;
  while (from < last - 1 && x > axes[from + 1].x) from++;
  const to = Math.min(from + 1, last);
  const part =
    from === to
      ? 0
      : Math.min(
          Math.max((x - axes[from].x) / (axes[to].x - axes[from].x), 0),
          1,
        );
  let nearest = -1;
  let least = REACH;
  for (const [i, points] of lines.entries()) {
    const a = points[from];
    const b = points[to];
    const only = a ?? b;
    if (!only) continue;
    // Without a line between the axes, the point itself has to be near.
    const distance =
      a && b
        ? Math.abs(a.y + (b.y - a.y) * part - y)
        : Math.hypot(only.x - x, only.y - y);
    if (distance < least) {
      least = distance;
      nearest = i;
    }
  }
  return nearest;
}
