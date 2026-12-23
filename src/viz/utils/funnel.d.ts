export type FunnelStage<Id extends string | number = string> = {
  id: Id;
  label: string;
  value: number;
};

export type FunnelStats<Id extends string | number = string> = {
  /** Bar length from 0 to 100, relative to the largest stage. */
  rows: { stage: FunnelStage<Id>; pct: number }[];
  /** Last stage over first. `null` with fewer than two stages. */
  overallRate: number | null;
};

/**
 * Bar length is relative to the largest stage, not the first: real funnels
 * are not always monotonic, and a later stage can exceed an earlier one.
 * Negative and non-finite values count as zero.
 */
export function getFunnelStats<Id extends string | number = string>(
  stages: ReadonlyArray<FunnelStage<Id>>,
): FunnelStats<Id>;
