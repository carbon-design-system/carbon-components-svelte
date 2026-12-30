export type PartOptions<T> = {
  value: (row: T, index: number) => unknown;
  label: (row: T, index: number) => unknown;
  /** Keeps parts with the same group together. */
  group?: (row: T, index: number) => unknown;
  /** Without `group`, puts all parts in one, not each in its own. */
  isLoose?: boolean;
};

export type PartItem<T> = {
  /** The group and the label, as `"group/label"`, or the label alone. */
  id: string;
  label: string;
  group: string | null;
  value: number;
  /** The part of all that shows, 0 to 1. */
  share: number;
  rows: ReadonlyArray<T>;
};

export type PartGroup<T> = {
  key: string | null;
  value: number;
  parts: ReadonlyArray<PartItem<T>>;
};

/** Sum rows by name and group, from the largest to the smallest. */
export function sumParts<T>(
  rows: ReadonlyArray<T>,
  options: PartOptions<T>,
): { total: number; groups: PartGroup<T>[] };
