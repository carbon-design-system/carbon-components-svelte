// @ts-check
// Path geometry for the `Line` mark, kept out of the component so a test can
// count how often it runs.
import { lttb } from "../utils/downsample-lttb.js";
import { pathLine } from "../utils/path-line.js";
import { yScaleOf } from "./model.js";

/**
 * Index range `[from, to]` covering rows inside the visible x domain, plus one
 * on each side so segments entering or leaving the plot still reach its edges.
 * Returns `null` when `xs` is not ascending or the scale cannot be inverted.
 *
 * @param {ReadonlyArray<number>} xs
 * @param {import("./model.js").ChartScales} scales
 * @returns {[number, number] | null}
 */
function visibleRange(xs, scales) {
  const n = xs.length;
  if (n === 0) return [0, -1];
  for (let i = 1; i < n; i++) {
    if (xs[i] < xs[i - 1]) return null;
  }
  const a = scales.x.invert(
    scales.horizontal ? scales.plot.y0 : scales.plot.x0,
  );
  const b = scales.x.invert(
    scales.horizontal ? scales.plot.y1 : scales.plot.x1,
  );
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);

  // First index at or past `lo`.
  let left = 0;
  let right = n;
  while (left < right) {
    const mid = (left + right) >>> 1;
    if (xs[mid] < lo) left = mid + 1;
    else right = mid;
  }
  const firstIn = left;

  // First index strictly past `hi`.
  left = firstIn;
  right = n;
  while (left < right) {
    const mid = (left + right) >>> 1;
    if (xs[mid] <= hi) left = mid + 1;
    else right = mid;
  }
  const lastIn = left - 1;

  if (firstIn >= n || lastIn < 0) return [0, -1];
  return [Math.max(0, firstIn - 1), Math.min(n - 1, lastIn + 1)];
}

/**
 * SVG path `d` for one series. A long series is downsampled to `budget`
 * points first, over an index array so the chart's own rows stay untouched.
 * When zoomed, the budget is spent on the rows inside the visible x domain
 * (plus one on each side so the line still reaches the plot edges).
 * A non-finite y is a gap.
 *
 * @param {import("./model.js").ChartGroup<any>} group
 * @param {import("./model.js").ChartScales} scales
 * @param {{ curve?: import("../utils/path-line.js").Curve, budget?: number }} [options]
 * @returns {string}
 */
export function buildLinePath(
  group,
  scales,
  { curve = "linear", budget } = {},
) {
  const n = group.xs.length;
  let start = 0;
  let count = n;
  /** @type {ReadonlyArray<number> | null} */
  let picked = null;
  if (budget !== undefined && n > budget) {
    const range = visibleRange(group.xs, scales);
    if (range) {
      start = range[0];
      count = Math.max(0, range[1] - range[0] + 1);
    }
    if (count > budget) {
      const indexes = Array.from({ length: count }, (_, offset) => {
        return start + offset;
      });
      picked = lttb(
        indexes,
        budget,
        (index) => group.xs[index],
        (index) => group.ys[index],
      );
      count = picked.length;
    }
  }

  /** @type {Array<{ x: number, y: number } | null>} */
  const points = new Array(count);
  for (let k = 0; k < count; k++) {
    const index = picked ? picked[k] : start + k;
    const value = group.ys[index];
    const along = scales.x.map(group.xs[index]);
    const across = yScaleOf(scales, group).map(value);
    if (!Number.isFinite(across)) {
      points[k] = null;
      continue;
    }
    points[k] = scales.horizontal
      ? { x: across, y: along }
      : { x: along, y: across };
  }
  // The monotone curve assumes pixel x only increases, which a horizontal
  // chart breaks.
  return pathLine(points, {
    curve: scales.horizontal ? "linear" : curve,
    precision: 1,
  });
}

/**
 * The series on either side of `at`, for a line that turns projected there.
 * The datum at `at`, or the last one before it, belongs to both halves, so
 * the two paths meet. A series that never reaches `at` is all before it. Rows are sliced, never
 * copied one by one, and a half with fewer than two points is `null`.
 *
 * @template T
 * @param {import("./model.js").ChartGroup<T>} group
 * @param {number} at
 * @returns {{ before: import("./model.js").ChartGroup<T> | null, after: import("./model.js").ChartGroup<T> | null }}
 */
export function splitAt(group, at) {
  const n = group.xs.length;
  // First index at or past `at`, assuming ascending x as the chart keeps it.
  let cut = 0;
  while (cut < n && group.xs[cut] < at) cut++;
  const touches = cut < n && group.xs[cut] === at;
  const beforeEnd = touches ? cut + 1 : cut;
  const before = beforeEnd >= 2 ? slice(group, 0, beforeEnd) : null;
  const start = touches ? cut : Math.max(0, cut - 1);
  const after = n - start >= 2 ? slice(group, start, n) : null;
  return { before, after };
}

/**
 * @template T
 * @param {import("./model.js").ChartGroup<T>} group
 * @param {number} from
 * @param {number} to
 * @returns {import("./model.js").ChartGroup<T>}
 */
function slice(group, from, to) {
  return {
    ...group,
    rows: group.rows.slice(from, to),
    xs: group.xs.slice(from, to),
    ys: group.ys.slice(from, to),
  };
}
