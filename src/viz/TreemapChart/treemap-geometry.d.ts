export type TreemapOptions<T> = {
  value: (row: T, index: number) => unknown;
  label: (row: T, index: number) => unknown;
  /** Keeps blocks with the same group together. */
  group?: (row: T, index: number) => unknown;
  /** Of the map, in pixels. */
  width: number;
  height: number;
};

export type TreemapItem<T> = {
  /** The group and the label, as `"group/label"`, or the label alone. */
  id: string;
  label: string;
  group: string | null;
  value: number;
  /** The part of all that shows, 0 to 1. */
  share: number;
  rows: ReadonlyArray<T>;
};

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
