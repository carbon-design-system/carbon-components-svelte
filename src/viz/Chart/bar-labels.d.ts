import type { BarMode, BarRect } from "./bar-geometry.js";
import type { ChartSeriesKey } from "./model.js";

export type BarLabel = {
  /** The bar's key, or `total:` and the slot for the total of a stack. */
  key: string;
  text: string;
  anchor: "start" | "middle";
  inside: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type BarLabelOptions = {
  mode: BarMode;
  where: "auto" | "outside" | "inside";
  horizontal: boolean;
  /** What a label may cover: the plot, and the margins without an axis. */
  room: { x0: number; x1: number; y0: number; y1: number };
  write: (value: number, series: ChartSeriesKey, slot?: number) => string;
};

/** The labels of the bars that have room for one, none over another. */
export function layoutBarLabels(
  bars: ReadonlyArray<BarRect>,
  options: BarLabelOptions,
): BarLabel[];
