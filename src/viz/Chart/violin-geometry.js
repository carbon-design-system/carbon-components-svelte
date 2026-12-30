// @ts-check
// Violin geometry for the `ChartViolins` mark, kept out of the component
// so a test can count how often it runs.

import { kernelDensity, silverman } from "../utils/density.js";
import { sortedFinite } from "../utils/quantiles.js";
import { lowEndOf } from "./model.js";

/** The rule of thumb is for one peak, and blurs two into one. */
const SHARPER = 0.7;

/**
 * One violin per entry whose category is on the x scale: the density of its
 * values from the lowest to the highest, mirrored about the category's
 * center. All share one scale, so equal areas are equal shares, on a log
 * axis too: the density is that of the places on the axis.
 *
 * @param {ReadonlyArray<import("./violin-geometry.d.ts").ViolinInput>} violins
 * @param {import("./model.js").ChartScales} scales
 * @param {{ padding?: number; maxWidth?: number; bandwidth?: number; points?: number }} [options]
 * @returns {import("./violin-geometry.d.ts").ViolinShape[]}
 */
export function buildViolins(violins, scales, options = {}) {
  const { padding = 0.2, maxWidth = 96, bandwidth, points = 96 } = options;
  const step = scales.step;
  if (!step) return [];
  const width = Math.max(8, Math.min(maxWidth, step * (1 - padding)));
  const half = width / 2;
  const { map } = scales.y;
  const unit = Number.isNaN(map(0)) ? map(10) - map(1) : map(1) - map(0);
  const reach = bandwidth && bandwidth * Math.abs(unit);

  const drawn = violins.flatMap((violin) => {
    const slot = scales.categories.indexOf(String(violin.x));
    const sorted = sortedFinite(
      violin.values.map((value) =>
        typeof value === "number" ? map(value) : null,
      ),
    );
    if (slot < 0 || sorted.length === 0) return [];
    const low = sorted[0];
    const high = sorted[sorted.length - 1];
    // Equal values have no density: a line says that they are all there.
    const density =
      low === high
        ? null
        : kernelDensity(sorted, {
            bandwidth: reach ?? silverman(sorted) * SHARPER,
            points,
            domain: [low, high],
          });
    return [{ violin, slot, low, density }];
  });
  const peak = Math.max(0, ...drawn.map(({ density }) => density?.peak ?? 0));

  return drawn.map(({ violin, slot, low, density }) => {
    const center = scales.x.map(slot);
    const at = (/** @type {number} */ along, /** @type {number} */ across) =>
      scales.horizontal
        ? `${round(along)},${round(center + across)}`
        : `${round(center + across)},${round(along)}`;
    const side = density
      ? density.points.map(({ x, y }) => ({
          along: x,
          across: (y / peak) * half,
        }))
      : [{ along: low, across: half }];
    const outline = [
      ...side.map(({ along, across }) => at(along, across)),
      ...side.map(({ along, across }) => at(along, -across)).reverse(),
    ];
    return {
      key: String(violin.x),
      slot,
      center,
      width,
      d: `M${outline.join("L")}Z`,
      q1: lowEndOf(scales.y, violin.q1),
      median: scales.y.map(violin.median),
      q3: lowEndOf(scales.y, violin.q3),
    };
  });
}

/** @param {number} value */
function round(value) {
  return Math.round(value * 100) / 100;
}
