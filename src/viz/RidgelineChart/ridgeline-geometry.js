// @ts-check
// Shapes for `RidgelineChart`: how often each value comes up per series, on
// one scale, so a tall ridge means the same in every row.

import { groupBy } from "../utils/accessor.js";
import { kernelDensity, silverman } from "../utils/density.js";
import { quantile, sortedFinite } from "../utils/quantiles.js";
import { hasShape } from "../utils/spread.js";
import { niceDomain } from "../utils/ticks.js";

/** Drawn points per bandwidth, enough for a smooth curve. */
const DETAIL = 4;
const MOST_POINTS = 480;

/**
 * The curve of each series. Knows no pixels, so a resize only places it.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./ridgeline-geometry.d.ts").RidgeOptions<T>} options
 * @returns {import("./ridgeline-geometry.d.ts").Ridges<T>}
 */
export function measureRidges(rows, { x, series, label, order, bandwidth }) {
  const entries = rows.map((row, i) => {
    const key = String(series(row, i));
    const value = x(row, i);
    return {
      row,
      key,
      label: String(label?.(row, i) ?? key),
      value: value === null || value === undefined ? null : Number(value),
    };
  });
  const groups = [...groupBy(entries, (entry) => entry.key).values()].map(
    (members) => {
      const values = sortedFinite(members.map((entry) => entry.value));
      return {
        key: members[0].key,
        label: members[0].label,
        rows: members.map((entry) => entry.row),
        values,
        median: values.length > 0 ? quantile(values, 0.5) : null,
      };
    },
  );
  if (order === "median") {
    const at = (/** @type {number | null} */ median) =>
      median ?? Number.POSITIVE_INFINITY;
    groups.sort((a, b) =>
      at(a.median) === at(b.median) ? 0 : at(a.median) - at(b.median),
    );
  }

  const filled = groups.filter((group) => group.values.length > 0);
  if (filled.length === 0) {
    return {
      ridges: groups.map(({ values, ...group }) => ({
        ...group,
        count: 0,
        peak: null,
        points: [],
        dots: [],
      })),
      domain: [0, 1],
      top: 0,
    };
  }
  const low = Math.min(...filled.map(({ values }) => values[0]));
  const high = Math.max(
    ...filled.map(({ values }) => values[values.length - 1]),
  );
  const shaped = filled.filter(({ values }) => hasShape(values));
  // One for all rows. With its own, a narrow row turns jagged beside a wide
  // one.
  const shared =
    bandwidth && bandwidth > 0
      ? bandwidth
      : quantile(
          sortedFinite(
            (shaped.length > 0 ? shaped : filled)
              .filter(({ values }) => values[0] < values[values.length - 1])
              .map(({ values }) => silverman(values)),
          ),
          0.5,
        ) || (high - low || Math.abs(high) || 1) / 20;
  // A tail doesn't cross zero when no value does.
  const domain = niceDomain(
    low >= 0 && high > 0 ? Math.max(0, low - 2 * shared) : low - 2 * shared,
    high <= 0 && low < 0 ? Math.min(0, high + 2 * shared) : high + 2 * shared,
  );
  const points = Math.min(
    MOST_POINTS,
    Math.max(64, Math.ceil(((domain[1] - domain[0]) / shared) * DETAIL)),
  );

  let top = 0;
  const ridges = groups.map(({ values, ...group }) => {
    // Four values close together would rise above every real ridge.
    if (!hasShape(values)) {
      return {
        ...group,
        count: values.length,
        peak: null,
        points: [],
        dots: values,
      };
    }
    const curve = kernelDensity(values, { bandwidth: shared, points, domain });
    const highest = curve.points.find((point) => point.y === curve.peak);
    top = Math.max(top, curve.peak);
    return {
      ...group,
      count: values.length,
      peak: highest?.x ?? null,
      points: curve.points,
      dots: [],
    };
  });
  return { ridges, domain, top };
}

/** A curve lower than this, in pixels, is the baseline. */
const FLAT = 0.5;

/** @param {number} value */
const round = (value) => Math.round(value * 100) / 100;

/**
 * Where each row stands and the paths of its ridge, which may rise into the
 * row above by `overlap` of a row.
 *
 * @template T
 * @param {import("./ridgeline-geometry.d.ts").Ridges<T>} measured
 * @param {{ width: number; rowHeight: number; overlap: number }} options
 * @returns {import("./ridgeline-geometry.d.ts").PlacedRidge[]}
 */
export function placeRidges({ ridges, domain, top }, options) {
  const { width, rowHeight, overlap } = options;
  const rise = rowHeight * (1 + overlap);
  const [from, to] = domain;
  const xOf = (/** @type {number} */ value) =>
    round(((value - from) / (to - from)) * width);
  return ridges.map(({ points, dots, median }, i) => {
    const y = round(rowHeight * (overlap + i + 1));
    if (points.length === 0 || median === null) {
      return {
        y,
        area: "",
        line: "",
        median: null,
        dots: dots.map((value, index) => ({ index, x: xOf(value) })),
      };
    }
    const yOf = (/** @type {number} */ part) => round(y - (part / top) * rise);
    const line = points
      .map((point) => `${xOf(point.x)},${yOf(point.y)}`)
      .join("L");
    return {
      y,
      area: `M${xOf(from)},${y}L${line}L${xOf(to)},${y}Z`,
      line: risen(
        points.map((point) => ({ x: xOf(point.x), y: yOf(point.y) })),
        y - FLAT,
      ),
      median: { x: xOf(median), y: yOf(heightAt(points, median)) },
      dots: [],
    };
  });
}

/**
 * The path of a curve where it leaves the baseline, from the last point on it
 * to the next.
 *
 * @param {ReadonlyArray<{ x: number; y: number }>} points
 * @param {number} limit
 */
function risen(points, limit) {
  let path = "";
  let isDrawn = false;
  for (const [i, { x, y }] of points.entries()) {
    const isKept =
      y < limit || points[i - 1]?.y < limit || points[i + 1]?.y < limit;
    if (isKept) path += `${isDrawn ? "L" : "M"}${x},${y}`;
    isDrawn = isKept;
  }
  return path;
}

/**
 * The height of a curve between two of its points.
 *
 * @param {ReadonlyArray<{ x: number; y: number }>} points
 * @param {number} x
 */
function heightAt(points, x) {
  const next = points.findIndex((point) => point.x >= x);
  if (next <= 0) return points[Math.max(0, next)].y;
  const a = points[next - 1];
  const b = points[next];
  return a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
}
