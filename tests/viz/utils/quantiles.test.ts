// @vitest-environment node
import { quantile, sortedFinite } from "../../../src/viz/utils/quantiles.js";

describe("quantile", () => {
  test("R-7 fixtures", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
  });

  test("p <= 0 returns the first value", () => {
    expect(quantile([3, 5, 9], 0)).toBe(3);
    expect(quantile([3, 5, 9], -1)).toBe(3);
  });

  test("p >= 1 returns the last value", () => {
    expect(quantile([3, 5, 9], 1)).toBe(9);
    expect(quantile([3, 5, 9], 2)).toBe(9);
  });

  test("empty input returns NaN", () => {
    expect(Number.isNaN(quantile([], 0.5))).toBe(true);
  });

  test("a single value returns that value regardless of p", () => {
    expect(quantile([7], 0.5)).toBe(7);
    expect(quantile([7], 0)).toBe(7);
    expect(quantile([7], 1)).toBe(7);
  });
});

describe("sortedFinite", () => {
  test("filters and sorts without mutating the input", () => {
    const values = [
      3,
      null,
      Number.NaN,
      1,
      undefined,
      Number.POSITIVE_INFINITY,
      2,
    ];
    const snapshot = [...values];
    expect(sortedFinite(values)).toEqual([1, 2, 3]);
    expect(values).toEqual(snapshot);
  });
});
