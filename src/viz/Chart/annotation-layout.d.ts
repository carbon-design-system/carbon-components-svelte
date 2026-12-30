import type { ChartRect } from "./context.js";
import type { ChartGroup, ChartScales } from "./model.js";

/** A note at a point of the data. */
export type ChartAnnotation = {
  x: number | Date | string;
  y: number;
  label: string;
  /** Sets the color of the point. The text color by default. */
  kind?: "error" | "warning" | "success" | "info";
};

export type PlacedAnnotation<Item> = {
  /** Its place in the list it was given in. */
  index: number;
  item: Item;
  x: number;
  y: number;
  /** Its label and the line to it, or `null` without room. */
  label: {
    box: ChartRect;
    leader: { x1: number; y1: number; x2: number; y2: number };
    text: { x: number; y: number; anchor: string };
  } | null;
};

/**
 * A given x as the chart counts it: the number of its slot where x is a
 * category. `NaN` for a category the chart doesn't have.
 */
export function dataX(scales: ChartScales, x: number | Date | string): number;

/** The annotations on the plot, each with the box of its label. */
export function placeAnnotations<Item extends ChartAnnotation>(
  items: ReadonlyArray<Item>,
  groups: ReadonlyArray<ChartGroup<any>>,
  scales: ChartScales,
  bars?: boolean,
): PlacedAnnotation<Item>[];
