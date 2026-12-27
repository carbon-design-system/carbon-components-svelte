// @ts-check
// Layer geometry for the `Area` mark, kept out of the component so a test can
// count how often it runs.

import { pathArea } from "../utils/path-area.js";
import { pathLine } from "../utils/path-line.js";
import { yScaleOf } from "./model.js";

/** @typedef {import("./area-geometry.d.ts").AreaLayer} AreaLayer */
/** @typedef {import("./area-geometry.d.ts").AreaOptions} AreaOptions */

/**
 * @typedef {object} StackEdge The layers at one x, bottom to top, in data
 * units. `null` for a series that has no layer there.
 * @property {Array<[from: number, to: number] | null>} layers
 * @property {number} total
 */

/**
 * The layers of the visible series between each two neighboring x values. A
 * series has a layer from its first to its last value, and only the layers
 * that span a segment pile up in it. So where one series ends and the next
 * begins, neither sits on the other. A stacked area has no meaning for a
 * negative value, so those count as zero, as do missing ones in between.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} visible
 * @param {import("./area-geometry.d.ts").AreaStack} stack
 */
function stackSegments(visible, stack) {
  /** @type {Set<number>} */
  const every = new Set();
  const series = visible.map((group) => {
    /** @type {Map<number, number>} */
    const own = new Map();
    let first = Number.POSITIVE_INFINITY;
    let last = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < group.xs.length; i++) {
      const x = group.xs[i];
      const value = group.ys[i];
      if (!Number.isFinite(x)) continue;
      every.add(x);
      if (!Number.isFinite(value)) continue;
      own.set(x, Math.max(value, 0));
      first = Math.min(first, x);
      last = Math.max(last, x);
    }
    return { own, first, last };
  });
  const xs = [...every].sort((a, b) => a - b);

  /**
   * @param {number} x
   * @param {number} from
   * @param {number} to
   * @returns {StackEdge}
   */
  const edgeAt = (x, from, to) => {
    const values = series.map(({ own, first, last }) =>
      first <= from && last >= to ? (own.get(x) ?? 0) : null,
    );
    let total = 0;
    for (const value of values) total += value ?? 0;
    let running = stack === "stream" ? -total / 2 : 0;
    /** @type {StackEdge["layers"]} */
    const layers = values.map((value) => {
      if (value === null) return null;
      const from = running;
      if (stack !== "normalized") running += value;
      else if (total > 0) running += value / total;
      return [from, running];
    });
    return { layers, total };
  };

  const segments = xs.slice(1).map((to, i) => ({
    from: xs[i],
    to,
    start: edgeAt(xs[i], xs[i], to),
    end: edgeAt(to, xs[i], to),
  }));
  return { xs, series, segments, edgeAt };
}

/**
 * The y extent a stacked or stream mark needs the chart to keep in view.
 * `null` for modes that fit inside the data's own extent.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @param {import("./area-geometry.d.ts").AreaStack} stack
 * @returns {[number, number] | null}
 */
export function areaExtent(groups, stack) {
  if (stack !== "stacked" && stack !== "stream") return null;
  const { xs, segments, edgeAt } = stackSegments(
    groups.filter((group) => !group.hidden),
    stack,
  );
  let max = xs.length === 1 ? edgeAt(xs[0], xs[0], xs[0]).total : 0;
  for (const { start, end } of segments) {
    max = Math.max(max, start.total, end.total);
  }
  return stack === "stream" ? [-max / 2, max / 2] : [0, max];
}

/**
 * One filled layer per visible series, bottom to top, with the line along its
 * upper edge.
 *
 * - `"none"`: every layer rises from the zero line and they overlap. A
 *   missing value is a gap.
 * - `"stacked"`, `"normalized"`, `"stream"`: layers pile up, each from its
 *   series' first to its last value. A missing value in between counts as zero
 *   rather than breaking every layer above it.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @param {import("./model.js").ChartScales} scales
 * @param {AreaOptions} [options]
 * @returns {AreaLayer[]}
 */
export function buildAreas(groups, scales, options = {}) {
  const { stack = "none", curve = "linear" } = options;
  const visible = groups.filter((group) => !group.hidden);
  if (visible.length === 0) return [];
  const path = { curve, precision: 1 };

  if (stack === "none") {
    return visible.map((group) => {
      // Each layer rises from zero on the axis its series is plotted on.
      const scale = yScaleOf(scales, group);
      /** @type {Map<number, number>} */
      const tops = new Map();
      const points = group.xs.map((x, i) => {
        const value = group.ys[i];
        const y = scale.map(value);
        if (!Number.isFinite(y)) return null;
        const point = { x: scales.x.map(x), y };
        tops.set(x, point.y);
        return point;
      });
      return {
        key: group.key,
        color: group.color,
        area: pathArea(points, scale.start, path),
        line: pathLine(points, path),
        tops,
        bases: tops,
      };
    });
  }

  const { series, segments, edgeAt } = stackSegments(visible, stack);

  /** @param {number} value */
  const mapStack = (value) => {
    const px = scales.y.map(value);
    return Number.isFinite(px) ? px : scales.y.start;
  };

  return visible.map((group, index) => {
    /** @type {Map<number, number>} */
    const tops = new Map();
    /** @type {Map<number, number>} */
    const bases = new Map();
    /** @type {Array<{ x: number, y: number } | null>} */
    const upper = [];
    /** @type {number[]} */
    const lower = [];

    /**
     * @param {number} x
     * @param {[from: number, to: number]} layer
     * @param {boolean} draw
     */
    const add = (x, [from, to], draw) => {
      const top = mapStack(to);
      const base = mapStack(from);
      // A neighbor that starts or ends here moves the layer up or down.
      if (draw && tops.has(x)) {
        if (tops.get(x) === top && bases.get(x) === base) return;
        upper.push(null);
        lower.push(base);
      }
      tops.set(x, top);
      bases.set(x, base);
      if (!draw) return;
      upper.push({ x: scales.x.map(x), y: top });
      lower.push(base);
    };

    for (const { from, to, start, end } of segments) {
      const [a, b] = [start.layers[index], end.layers[index]];
      if (!a || !b) continue;
      add(from, a, true);
      add(to, b, true);
    }
    const { first, last } = series[index];
    if (first === last) {
      const only = edgeAt(first, first, first).layers[index];
      if (only) add(first, only, false);
    }
    return {
      key: group.key,
      color: group.color,
      area: pathArea(upper, lower, path),
      line: pathLine(upper, path),
      tops,
      bases,
    };
  });
}
