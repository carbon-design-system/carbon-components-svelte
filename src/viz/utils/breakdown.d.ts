/** A way to split the rows. */
export type BreakdownDimension = {
  /** The property of a row that holds the group. */
  key: string;
  /** The name of the dimension. */
  text: string;
  /** Writes a group. By default, it is written as it is. */
  format?: (value: any) => string;
};

/** One picked group. */
export type BreakdownStep = {
  /** The `key` of the dimension. */
  key: string;
  /** The picked value of that dimension. */
  value: any;
};

export type BreakdownGroup = {
  /** What the rows of the group hold. `undefined` for the folded groups. */
  value: any;
  /** The sum of the group. */
  total: number;
  /** Bar length, 0 to 100, of the largest in the column. */
  pct: number;
  /** `true` when the group goes against the whole. */
  against: boolean;
};

export type BreakdownColumn = {
  /** Names the place and the split, so an opened column stays open. */
  id: string;
  /** Its place in the path, which another split doesn't change. */
  place: string;
  /** The step the column splits, or `null` for the whole. */
  step: BreakdownStep | null;
  /** The sum of the column. */
  total: number;
  /** What the column is split by, or `null` when nothing divides it. */
  dimension: BreakdownDimension | null;
  /** What it can be split by. */
  options: BreakdownDimension[];
  groups: BreakdownGroup[];
  /** The smallest groups as one, or `null` when none are folded. */
  others: (BreakdownGroup & { count: number }) | null;
  /** The index in `groups` of the picked one, or -1. */
  picked: number;
};

export type BreakdownInput<Row> = {
  rows: ReadonlyArray<Row>;
  value: import("./accessor.js").Accessor<Row, number>;
  dimensions: ReadonlyArray<BreakdownDimension>;
  path?: ReadonlyArray<BreakdownStep>;
  /** The `key` of the last column's split. */
  next?: string;
  /** How many groups to keep in a column. All when left out. */
  limit?: number;
  /** The columns, by `id`, that show every group. */
  opened?: ReadonlySet<string>;
};

/**
 * One column per split of the rows: the whole first, then each group of
 * `path`. A step whose group isn't in the rows ends the path. The groups of a
 * column, the folded ones included, add up to its total.
 */
export function getBreakdown<Row>(
  input: BreakdownInput<Row>,
): BreakdownColumn[];
