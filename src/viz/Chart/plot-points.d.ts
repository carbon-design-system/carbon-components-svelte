import type { ChartGroup, ChartScales } from "./model.js";

export type PlotPoint = {
  /** `"series:index"`. */
  key: string;
  x: number;
  y: number;
};

/** Where every point of the visible series is in the drawing. */
export function plotPoints(
  groups: ReadonlyArray<ChartGroup<any>>,
  scales: ChartScales,
): PlotPoint[];
