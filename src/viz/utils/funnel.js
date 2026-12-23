// @ts-check
// Funnel math: bar length per stage, and the conversion from first to last.

/**
 * Bar length is relative to the largest stage, not the first: real funnels
 * are not always monotonic, and a later stage can exceed an earlier one.
 * Negative and non-finite values count as zero.
 *
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./funnel.d.ts").FunnelStage<Id>>} stages
 * @returns {import("./funnel.d.ts").FunnelStats<Id>}
 */
export function getFunnelStats(stages) {
  const values = stages.map(({ value }) =>
    Number.isFinite(value) && value > 0 ? value : 0,
  );
  const max = values.reduce((a, b) => Math.max(a, b), 0);
  return {
    rows: stages.map((stage, i) => ({
      stage,
      pct: max > 0 ? (values[i] / max) * 100 : 0,
    })),
    overallRate:
      values.length > 1 && values[0] > 0
        ? values[values.length - 1] / values[0]
        : null,
  };
}
