import type { PartItem, PartOptions } from "../utils/sum-parts.js";

export type TreemapOptions<T> = Omit<PartOptions<T>, "isLoose"> & {
  /** Of the map, in pixels. */
  width: number;
  height: number;
};

export type TreemapItem<T> = PartItem<T>;

export type TreemapBlock<T> = TreemapItem<T> & {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Treemap<T> = {
  total: number;
  blocks: ReadonlyArray<TreemapBlock<T>>;
};

/** Tile rows by group and label, from the largest to the smallest. */
export function buildTreemap<T>(
  rows: ReadonlyArray<T>,
  options: TreemapOptions<T>,
): Treemap<T>;

/** The groups with a name in `names`: their own, or that of a block. Without groups, the one of all blocks is `""`. */
export function markedGroups<T>(
  rows: ReadonlyArray<T>,
  names: ReadonlySet<string>,
  options: Pick<PartOptions<T>, "label" | "group">,
): Set<string>;
