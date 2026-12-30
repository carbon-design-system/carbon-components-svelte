import type { ChartScales } from "./model.js";

export type ViolinInput = {
  /** The category, as it appears on the x scale. */
  x: string | number;
  values: ReadonlyArray<number | null | undefined>;
  q1: number;
  median: number;
  q3: number;
};

/**
 * Pixel positions for one violin. `center` and `width` run along the x
 * scale. Everything else runs along the y scale.
 */
export type ViolinShape = {
  key: string;
  /** Tells it from the dots of a group with too few values. */
  dots?: undefined;
  /** Index of the category, which the chart's hover compares against. */
  slot: number;
  center: number;
  width: number;
  /** The outline, both sides. */
  d: string;
  q1: number;
  median: number;
  q3: number;
};

/** One violin per entry whose category is on the x scale, all on one scale. */
export function buildViolins(
  violins: ReadonlyArray<ViolinInput>,
  scales: ChartScales,
  options?: {
    padding?: number;
    maxWidth?: number;
    bandwidth?: number;
    points?: number;
  },
): ViolinShape[];
