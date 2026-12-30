import type { PartItem, PartOptions } from "../utils/sum-parts.js";

export type PackOptions<T> = Omit<PartOptions<T>, "isLoose"> & {
  /** Of the square the circles are in, in pixels. */
  side: number;
};

export type PackCircle<T> = PartItem<T> & { cx: number; cy: number; r: number };

export type Pack<T> = {
  total: number;
  /** Around the circles of each named group. */
  rings: ReadonlyArray<{ key: string; cx: number; cy: number; r: number }>;
  circles: ReadonlyArray<PackCircle<T>>;
};

/** Pack rows by group and label, from the largest to the smallest. */
export function buildPack<T>(
  rows: ReadonlyArray<T>,
  options: PackOptions<T>,
): Pack<T>;
