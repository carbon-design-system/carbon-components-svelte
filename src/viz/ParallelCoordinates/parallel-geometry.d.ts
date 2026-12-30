import type { NumberFormat } from "../utils/format-compact.js";
import type { LinearScale } from "../utils/scale-linear.js";

/** A measure with an axis of its own. */
export type ParallelDimension = {
  /** The property of the rows it reads. */
  key: string;
  /** Defaults to its key. */
  label?: string;
  /**
   * The ends of the axis, the lower one first. Defaults to round values
   * around those of the rows. Turned around, the lowest value is at the top.
   */
  domain?: readonly [number, number];
  format?: NumberFormat;
};

/** The values that rows can have, by the key of a dimension. */
export type ParallelBrushes = Record<string, readonly [number, number]>;

/** A row, as the events have it. */
export type ParallelItem<T = any> = {
  index: number;
  label: string;
  /** `null` without `series`. */
  series: string | null;
  datum: T;
};

export type ParallelMeasure = {
  key: string;
  label: string;
  domain: readonly [number, number];
  format: NumberFormat | undefined;
  /** By row. `NaN` for none. */
  values: number[];
};

/** The dimensions with the values of the rows. */
export function readMeasures(
  rows: ReadonlyArray<unknown>,
  dimensions: ReadonlyArray<string | ParallelDimension>,
): ParallelMeasure[];

/** How wide the axes have to be so that no text is over another. */
export function leastWidth(widths: ReadonlyArray<number>): number;

export type ParallelAxis = { x: number; scale: LinearScale };

/** Axes at the same distance, the first and the last at the edges. */
export function layoutAxes(
  measures: ReadonlyArray<{ domain: readonly [number, number] }>,
  box: { width: number; top: number; bottom: number },
): ParallelAxis[];

/** A row as a point on each axis, or `null`. */
export function rowPoints(
  measures: ReadonlyArray<ParallelMeasure>,
  axes: ReadonlyArray<ParallelAxis>,
  row: number,
): Array<{ x: number; y: number } | null>;

/** The points of a row that have no line, with missing values around them. */
export function lonePoints(
  points: ReadonlyArray<{ x: number; y: number } | null>,
): Array<{ x: number; y: number }>;

/** Whether the values of a row are in every range. */
export function isInside(
  measures: ReadonlyArray<ParallelMeasure>,
  brushes: ParallelBrushes,
  row: number,
): boolean;

/**
 * A range with one end at `value`, or `null` for the whole axis. The other
 * end goes along when it is passed.
 */
export function moveEnd(
  domain: readonly [number, number],
  range: readonly [number, number] | undefined,
  end: 0 | 1,
  value: number,
): [number, number] | null;

/** The distance between two values that a brush can stop at. */
export function brushStep(domain: readonly [number, number]): number;

/** The line nearest to a point, or -1 with none within reach. */
export function nearestLine(
  lines: ReadonlyArray<ReadonlyArray<{ x: number; y: number } | null>>,
  axes: ReadonlyArray<{ x: number }>,
  x: number,
  y: number,
): number;
