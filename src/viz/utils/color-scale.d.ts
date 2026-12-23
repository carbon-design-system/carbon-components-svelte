import type { VizSequentialHue } from "./tokens.js";

/**
 * Sequential color for `t` in `[0, 1]`, low to high, as a `var()` reference.
 * `"transparent"` for a non-finite `t`. Step 01 matches the background, so
 * pass `minStep: 2` when a zero value should still be visible.
 */
export function sequentialColor(
  t: number,
  hue?: VizSequentialHue,
  options?: { minStep?: number },
): string;
