import type { ShareItem } from "./shares.js";

export type RankItem<Id extends string | number = string> = ShareItem<Id> & {
  /** Where the label links to, when the rows are not selectable. */
  href?: string;
  /** A value to mark on the row, such as the usual one. */
  marker?: number | null;
};

export type RankRow<Id extends string | number = string> = {
  /** The source item, or a synthetic `"other"` item for the folded remainder. */
  item: RankItem<Id>;
  /** The items folded into this row, or `null` for a ranked row. */
  items: ReadonlyArray<RankItem<Id>> | null;
  /** The value, with negative and non-finite input counted as zero. */
  value: number;
  /** 1-based position, or `null` for the folded row. */
  rank: number | null;
  /** Share of the total of every item, 0 to 1. */
  share: number;
  /** The share in whole percent. The shares of all items add up to 100. */
  rounded: number;
  /** Bar length relative to the largest row, 0 to 100. */
  pct: number;
  /** The marked value, or `null` without one. */
  marker: number | null;
  /** Where the mark is, relative to the largest row, 0 to 100. */
  markerPct: number;
  /** The marked value as a share of the total of every item. */
  markerShare: number;
  index: number;
};

export type Ranks<Id extends string | number = string> = {
  rows: RankRow<Id>[];
};

/**
 * Rank items by value. Rows are sorted descending unless `sort` is `false`,
 * and numbered from 1. With `top`, only the first `top` rows are kept; with
 * `other` as well, the remainder folds into one unranked trailing row. Bar
 * length (`pct`) is relative to the largest row, the folded one included.
 * Share is relative to the total of every item. Negative and non-finite
 * values count as zero, and such a marker as none. The largest marker counts
 * for the bar length too, so each has a place. The folded row has one when
 * all of its items do.
 */
export function getRanks<Id extends string | number = string>(
  items: ReadonlyArray<RankItem<Id>>,
  options?: {
    top?: number;
    other?: boolean;
    otherLabel?: string;
    sort?: boolean;
  },
): Ranks<Id>;
