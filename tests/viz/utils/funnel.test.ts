import { getFunnelStats } from "../../../src/viz/utils/funnel.js";

const stats = (...values: number[]) => {
  const { rows, overallRate } = getFunnelStats(
    values.map((value, i) => ({ id: i, label: `Stage ${i}`, value })),
  );
  return { pct: rows.map((row) => row.pct), overallRate };
};

describe("getFunnelStats", () => {
  test("bars are relative to the largest stage, also when a later one is larger", () => {
    expect(stats(10000, 6000, 3000, 900)).toEqual({
      pct: [100, 60, 30, 9],
      overallRate: 0.09,
    });
    expect(stats(100, 50, 200, 20).pct).toEqual([50, 25, 100, 10]);
  });

  test("negative and non-finite values count as zero", () => {
    expect(stats(-5, Number.NaN, 10).pct).toEqual([0, 0, 100]);
  });

  test("has no conversion without two stages or from zero", () => {
    expect(stats()).toEqual({ pct: [], overallRate: null });
    expect(stats(5).overallRate).toBeNull();
    expect(stats(0, 5).overallRate).toBeNull();
  });
});
