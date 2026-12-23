// @ts-check
// Sparkline geometry math, kept DOM-free so it can be unit-tested without
// rendering the component.
import { pathArea } from "./path-area.js";
import { pathLine } from "./path-line.js";

/**
 * A plotted point in SVG user units.
 * @typedef {{ x: number, y: number }} SparklinePoint
 */

/**
 * A single bar's geometry in SVG user units.
 * @typedef {{ x: number, y: number, width: number, height: number }} SparklineBar
 */

/**
 * The value range a series is plotted against.
 * @typedef {{ min: number, max: number }} SparklineDomain
 */

/**
 * Replace missing and non-finite entries (`null`, `NaN`, `Infinity`) with
 * `null`. Positions are kept, so a missing sample stays a gap at its own
 * slot instead of pulling every later value one step to the left.
 *
 * @param {ReadonlyArray<number | null | undefined>} values
 * @returns {Array<number | null>}
 */
export function normalizeSparklineValues(values) {
  return values.map((value) =>
    typeof value === "number" && Number.isFinite(value) ? value : null,
  );
}

/**
 * The `[min, max]` of `values` itself, with no override applied. Empty input
 * has no extent, so it reports `0` on both ends.
 *
 * @param {ReadonlyArray<number | null>} values
 * @returns {SparklineDomain}
 */
function getDataExtent(values) {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (value === null) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }

  return min <= max ? { min, max } : { min: 0, max: 0 };
}

/**
 * The value range to plot `values` against: the data extent, with `min`/`max`
 * overrides applied, optionally widened to include `0`. A zero-width extent
 * (a flat series, or a single value) is expanded symmetrically by `1` so it
 * lands on the vertical center instead of collapsing to a point.
 *
 * @param {ReadonlyArray<number | null>} values
 * @param {Object} [options]
 * @param {number} [options.min] Domain floor override.
 * @param {number} [options.max] Domain ceiling override.
 * @param {boolean} [options.includeZero] Widen the domain to include `0`.
 * @returns {SparklineDomain}
 */
export function getSparklineDomain(
  values,
  { min, max, includeZero = false } = {},
) {
  const extent = getDataExtent(values);

  let lo = min ?? extent.min;
  let hi = max ?? extent.max;

  if (includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }

  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }

  return { min: lo, max: hi };
}

/**
 * The range of a line without an axis: its own, but at least a quarter of its
 * middle value, so that a change of 1% looks like one.
 *
 * @param {ReadonlyArray<number | null>} values
 * @returns {SparklineDomain}
 */
export function getTrendDomain(values) {
  const { min, max } = getDataExtent(values);
  const middle = (min + max) / 2;
  const half = Math.max(max - min, Math.abs(middle) / 4) / 2;
  return { min: middle - half, max: middle + half };
}

/**
 * Plot `values` as points inside a `width` x `height` viewBox. `x` spreads
 * evenly across `[padding, width - padding]`; a single value sits centered at
 * `width / 2`. `y` maps the domain to `[height - padding, padding]` (low to
 * high), clamping values that fall outside an overridden domain. A `null`
 * value yields a `null` point at the same index.
 *
 * @param {ReadonlyArray<number | null>} values
 * @param {Object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {number} [options.padding]
 * @param {number} [options.min] Domain floor override.
 * @param {number} [options.max] Domain ceiling override.
 * @returns {Array<SparklinePoint | null>}
 */
export function getSparklinePoints(
  values,
  { width, height, padding = 0, min, max },
) {
  const count = values.length;
  if (count === 0) return [];

  const domain = getSparklineDomain(values, { min, max });
  const span = domain.max - domain.min;
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;

  return values.map((value, index) => {
    if (value === null) return null;
    const x =
      count === 1 ? width / 2 : padding + (index / (count - 1)) * innerWidth;
    const clamped = Math.min(domain.max, Math.max(domain.min, value));
    const y = padding + ((domain.max - clamped) / span) * innerHeight;
    return { x, y };
  });
}

/**
 * An SVG path `d` for a polyline through `points`. A `null` point is a gap:
 * the line stops and resumes after it. A lone point becomes a zero-length
 * segment, which the round line caps paint as a dot.
 *
 * @param {ReadonlyArray<SparklinePoint | null>} points
 * @returns {string}
 */
export function toLinePath(points) {
  return pathLine(points);
}

/**
 * An SVG path `d` for the filled area under the polyline through `points`,
 * closed down to `baselineY`. Each run between gaps closes on its own.
 *
 * @param {ReadonlyArray<SparklinePoint | null>} points
 * @param {number} baselineY
 * @returns {string}
 */
export function toAreaPath(points, baselineY) {
  return pathArea(points, baselineY);
}

/**
 * Plot `values` as bars inside a `width` x `height` viewBox. The domain
 * includes `0` so every bar has a baseline to draw from; negative values draw
 * downward from it. When the bars would not fit, the gap shrinks first (down
 * to `0`) and then the bars do, so a long series never overflows `width`. A
 * `null` value yields a `null` bar and leaves its slot empty.
 *
 * @param {ReadonlyArray<number | null>} values
 * @param {Object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {number} [options.gap]
 * @param {number} [options.min] Domain floor override.
 * @param {number} [options.max] Domain ceiling override.
 * @returns {Array<SparklineBar | null>}
 */
export function getSparklineBars(values, { width, height, gap = 0, min, max }) {
  const count = values.length;
  if (count === 0) return [];

  const domain = getSparklineDomain(values, { min, max, includeZero: true });
  const span = domain.max - domain.min;
  // Keep bars at least 1 unit wide by giving up gap first.
  const maxGap = count > 1 ? Math.max(0, (width - count) / (count - 1)) : 0;
  const barGap = Math.min(gap, maxGap);
  const barWidth = (width - barGap * (count - 1)) / count;
  const baselineY = height - ((0 - domain.min) / span) * height;

  return values.map((value, index) => {
    if (value === null) return null;
    const clamped = Math.min(domain.max, Math.max(domain.min, value));
    const valueY = height - ((clamped - domain.min) / span) * height;

    return {
      x: index * (barWidth + barGap),
      y: Math.min(valueY, baselineY),
      width: barWidth,
      height: Math.abs(valueY - baselineY),
    };
  });
}
