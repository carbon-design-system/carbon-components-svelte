// @ts-check
// Swarm geometry for the `ChartSwarm` mark, kept out of the component so
// a test can count how often it runs.

import { beeswarm } from "../utils/beeswarm.js";

/** Dots smaller than this are hard to see. */
const SMALLEST = 2;

/**
 * One dot per value in each entry whose category is on the x scale, spread
 * across the slot only as far as needed so none overlap. When one swarm is
 * wider than its slot, the dots of all shrink together, so they stay
 * comparable. Only then is a swarm squeezed to fit.
 *
 * @param {ReadonlyArray<import("./swarm-geometry.d.ts").SwarmInput>} swarms
 * @param {import("./model.js").ChartScales} scales
 * @param {{ radius?: number; padding?: number }} [options]
 * @returns {import("./swarm-geometry.d.ts").SwarmShape[]}
 */
export function buildSwarms(swarms, scales, options = {}) {
  const { radius = 3, padding = 0.1 } = options;
  const step = scales.step;
  if (!step) return [];
  const half = Math.max((step * (1 - padding)) / 2, radius);

  const drawn = swarms.flatMap((swarm) => {
    const slot = scales.categories.indexOf(String(swarm.x));
    if (slot < 0) return [];
    const values = swarm.values.flatMap((value, index) => {
      if (typeof value !== "number") return [];
      const along = scales.y.map(value);
      return Number.isFinite(along) ? [{ index, value, along }] : [];
    });
    return [{ key: String(swarm.x), slot, values }];
  });
  const lay = (/** @type {number} */ size) =>
    drawn.map(({ values }) => {
      const offsets = beeswarm(
        values.map(({ along }) => along),
        size,
      );
      const reach = offsets.reduce(
        (most, offset) => Math.max(most, Math.abs(offset)),
        0,
      );
      return { offsets, reach };
    });

  let size = radius;
  let laid = lay(size);
  while (size > SMALLEST && laid.some(({ reach }) => reach + size > half)) {
    size = Math.max(SMALLEST, size - 0.25);
    laid = lay(size);
  }

  return drawn.map(({ key, slot, values }, i) => {
    const { offsets, reach } = laid[i];
    const center = scales.x.map(slot);
    const squeeze = reach + size > half ? (half - size) / reach : 1;
    return {
      key,
      slot,
      center,
      radius: size,
      dots: values.map((dot, j) => ({
        ...dot,
        across: center + offsets[j] * squeeze,
      })),
    };
  });
}
