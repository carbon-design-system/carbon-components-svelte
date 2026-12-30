// @ts-check
import { yScaleOf } from "./model.js";

/**
 * Where every point of the visible series is in the drawing.
 *
 * @param {ReadonlyArray<import("./model.js").ChartGroup<any>>} groups
 * @param {import("./model.js").ChartScales} scales
 * @returns {import("./plot-points.d.ts").PlotPoint[]}
 */
export function plotPoints(groups, scales) {
  /** @type {import("./plot-points.d.ts").PlotPoint[]} */
  const points = [];
  for (const group of groups) {
    if (group.hidden) continue;
    const y = yScaleOf(scales, group);
    for (let i = 0; i < group.xs.length; i++) {
      const along = scales.x.map(group.xs[i]);
      const across = y.map(group.ys[i]);
      if (!Number.isFinite(along) || !Number.isFinite(across)) continue;
      points.push({
        key: `${group.key}:${i}`,
        x: scales.horizontal ? across : along,
        y: scales.horizontal ? along : across,
      });
    }
  }
  return points;
}
