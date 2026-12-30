import type { ChartRect } from "./context.js";

export type QuadrantNameOptions = {
  plot: { x0: number; x1: number; y0: number; y1: number };
  /** Where the two lines cross. */
  at: { x: number; y: number };
  points: ReadonlyArray<{ x: number; y: number }>;
  widthOf: (name: string) => number;
};

export type QuadrantName = {
  /** From 0 at the top left to 3 at the bottom right. */
  corner: number;
  text: string;
  x: number;
  /** The baseline. */
  y: number;
  anchor: "start" | "end";
  box: ChartRect;
  /** Whether it covers a point, where no place was free. */
  covers: boolean;
};

/** A place for the name of each quadrant that covers the fewest points. */
export function placeQuadrantNames(
  names: ReadonlyArray<string>,
  options: QuadrantNameOptions,
): QuadrantName[];
