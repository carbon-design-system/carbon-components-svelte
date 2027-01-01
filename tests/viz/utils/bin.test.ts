// @vitest-environment node
import { bin } from "../../../src/viz/utils/bin.js";

describe("bin", () => {
  test("the last bin includes its upper edge", () => {
    const bins = bin([1, 2, 3, 4], { bins: 2, nice: false });
    expect(bins).toEqual([
      { x0: 1, x1: 2.5, count: 2 },
      { x0: 2.5, x1: 4, count: 2 },
    ]);
  });

  test("returns an empty array for empty input", () => {
    expect(bin([])).toEqual([]);
  });

  test("a single distinct value yields one bin", () => {
    expect(bin([5, 5, 5])).toEqual([{ x0: 5, x1: 5, count: 3 }]);
  });

  test("bins: 3, nice: false gives exact edges", () => {
    expect(bin([1, 2, 3, 10], { bins: 3, nice: false })).toEqual([
      { x0: 1, x1: 4, count: 3 },
      { x0: 4, x1: 7, count: 0 },
      { x0: 7, x1: 10, count: 1 },
    ]);
  });

  test("an explicit domain drops values outside it", () => {
    const bins = bin([1, 5, 100], { domain: [0, 10] });
    const total = bins.reduce((sum, b) => sum + b.count, 0);
    expect(total).toBe(2);
    expect(bins[0].x0).toBe(0);
    expect(bins[bins.length - 1].x1).toBe(10);
  });

  test("each binning rule sets its own count", () => {
    const values = Array.from({ length: 100 }, (_, i) => i);
    expect(bin(values, { bins: "freedman-diaconis" })).toHaveLength(5);
    expect(bin(values, { bins: "sturges" })).toHaveLength(10);
  });

  test("edges derived by index do not drift", () => {
    const bins = bin([0, 0.7], { bins: 7, domain: [0, 0.7], nice: false });
    const x0s = bins.map((b) => Math.round(b.x0 * 1e10) / 1e10);
    expect(x0s).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
  });

  test("non-finite input values are ignored", () => {
    const bins = bin([
      1,
      Number.NaN,
      2,
      Number.POSITIVE_INFINITY,
      null,
      undefined,
      3,
    ]);
    const total = bins.reduce((sum, b) => sum + b.count, 0);
    expect(total).toBe(3);
  });

  test("bins on a log scale have the powers of ten as edges", () => {
    const bins = bin([0, -3, 1, 9.9, 10, 1000, 5000], {
      bins: 4,
      scale: "log",
    });

    expect(bins.map(({ x0, x1 }) => [x0, x1])).toEqual([
      [1, 10],
      [10, 100],
      [100, 1000],
      [1000, 10000],
    ]);
    // Zero and less are left out, and an edge belongs to the bin it opens.
    expect(bins.map(({ count }) => count)).toEqual([2, 1, 0, 2]);
  });

  test("more bins split each decade of a log scale alike, and fewer join decades", () => {
    const values = [20, 400, 80];
    const edges = (bins: number, list = values) =>
      bin(list, { bins, scale: "log" }).map(({ x0 }) => Math.log10(x0));

    const split = edges(4);
    expect(split).toHaveLength(5);
    for (let i = 1; i < split.length; i++) {
      expect(split[i] - split[i - 1]).toBeCloseTo(1 / 3);
    }
    expect(edges(2, [1, 1e6])).toEqual([0, 3]);
  });

  test("a log scale without nice edges keeps the ends of its range", () => {
    const bins = bin([3, 30, 300], {
      bins: 2,
      domain: [3, 300],
      nice: false,
      scale: "log",
    });

    expect([bins[0].x0, bins[1].x1]).toEqual([3, 300]);
    expect(bins[0].x1).toBeCloseTo(30);
  });

  test("a log scale without a value above zero counts as a linear one", () => {
    expect(bin([-4, -2, 0], { bins: 2, scale: "log" })).toEqual(
      bin([-4, -2, 0], { bins: 2 }),
    );
  });
});
