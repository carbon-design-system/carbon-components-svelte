// @ts-check
// Map a normalized value onto a step of a sequential ramp.
import { VIZ_SEQUENTIAL_STEPS } from "./tokens.js";

/**
 * Sequential color for `t` in `[0, 1]`, low to high, as a `var()` reference.
 * `"transparent"` for a non-finite `t`. Step 01 matches the background, so
 * pass `minStep: 2` when a zero value should still be visible.
 *
 * @param {number} t
 * @param {import("./tokens.d.ts").VizSequentialHue} [hue]
 * @param {{ minStep?: number }} [options]
 * @returns {string}
 */
export function sequentialColor(t, hue = "blue", { minStep = 1 } = {}) {
  if (!Number.isFinite(t)) return "transparent";
  const steps = VIZ_SEQUENTIAL_STEPS - minStep + 1;
  const offset = Math.floor(Math.min(1, Math.max(0, t)) * steps);
  const step = Math.min(VIZ_SEQUENTIAL_STEPS, minStep + offset);
  return `var(--cds-viz-seq-${hue}-${String(step).padStart(2, "0")})`;
}
