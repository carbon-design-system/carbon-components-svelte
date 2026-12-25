import type { VizColor } from "./tokens.js";

export type ShareItem<Id extends string | number = string> = {
  id: Id;
  label: string;
  value: number;
  /** Overrides the palette color for this item. */
  color?: VizColor;
};

export type ShareSegment<Id extends string | number = string> = {
  /** The source item, or a synthetic `"other"` item for the folded tail. */
  item: ShareItem<Id>;
  /** The items folded into this segment, or `null` for a regular segment. */
  items: ReadonlyArray<ShareItem<Id>> | null;
  /** The value, with negative and non-finite input counted as zero. */
  value: number;
  /** Share of the total, or of `whole`, 0 to 1. */
  share: number;
  /** Share of the total, or of `whole`, 0 to 100. */
  pct: number;
  /** The share in whole percent. All of them add up to 100 with the rest. */
  rounded: number;
  index: number;
};

export type Shares<Id extends string | number = string> = {
  total: number;
  /** What is left of `whole`, or 0. */
  rest: number;
  /** Share of `whole` that is left, 0 to 1. */
  restShare: number;
  /** The share that is left in whole percent. */
  restRounded: number;
  segments: ShareSegment<Id>[];
};

/**
 * How many of `count` units each share gets, by largest remainder, so shares
 * that sum to 1 get `count` units. A tie goes to the smaller part.
 */
export function largestRemainder(
  shares: ReadonlyArray<number>,
  count: number,
): number[];

/**
 * Share of the total for each item, in input order. Negative and non-finite
 * values count as zero. With `maxSegments`, the first `maxSegments - 1` items
 * keep their own segment and the rest fold into one trailing segment, so sort
 * by value first to fold the smallest. With a `whole` above the total, shares
 * are of the whole, and `rest` is what no item takes. The rounded shares,
 * the rest included, add up to 100.
 */
export function getShares<Id extends string | number = string>(
  items: ReadonlyArray<ShareItem<Id>>,
  options?: { maxSegments?: number; otherLabel?: string; whole?: number },
): Shares<Id>;
