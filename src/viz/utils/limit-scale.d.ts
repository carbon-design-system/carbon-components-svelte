import type { Bin } from "./bin.d.ts";

export type LimitScale = {
  /** Where the limit can stand, from start to end. */
  edges: number[];
  /** One between each two edges. Empty where no bin was given. */
  cells: { x0: number; count: number }[];
};

/**
 * The edges of the bins and the cells between them. A gap between two bins
 * becomes an empty cell, so nothing is missing from the scale.
 */
export function getLimitScale(bins: ReadonlyArray<Bin>): LimitScale;

/** The index of the edge closest to `value`, the first without one. */
export function nearestEdge(
  edges: ReadonlyArray<number>,
  value: number | null | undefined,
): number;

/**
 * Where `value` is, from 0 to 1. Every cell is as wide as the next, however
 * much it covers. `null` past either end.
 */
export function toShare(
  edges: ReadonlyArray<number>,
  value: number,
): number | null;
