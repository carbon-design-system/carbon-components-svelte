export type CombineOptions<T> = {
  sets: ReadonlyArray<{ id: string | number }>;
  membership: (
    row: T,
    index: number,
  ) => ReadonlyArray<string | number> | null | undefined;
  sort: "size" | "degree";
  /** How many combinations to keep. The others are one entry. */
  top: number;
};

type Amount = {
  /** How many rows. */
  size: number;
  /** Of the rows that are in a set, from 0 to 1. */
  share: number;
};

export type Combinations<T> = {
  /** How many rows each set has, alone or with others. */
  totals: number[];
  entries: Array<
    Amount & {
      /** The ids of its sets, joined with `+`. */
      key: string;
      ids: string[];
      /** The places of its sets in `sets`. */
      members: number[];
      rows: T[];
      /** The length of the bar, in percent of the longest. */
      pct: number;
    }
  >;
  /** What `top` leaves out, or `null`. */
  others: (Amount & { count: number }) | null;
};

/**
 * Count the rows by all the sets each is in. A row in two sets counts for the
 * two together, and not for either alone. Rows without a set are left out.
 */
export function combineSets<T>(
  rows: ReadonlyArray<T>,
  options: CombineOptions<T>,
): Combinations<T>;
