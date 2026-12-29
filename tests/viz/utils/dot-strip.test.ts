// @vitest-environment node
import { getDotStripGeometry } from "../../../src/viz/utils/dot-strip.js";

const pcts = (input: Parameters<typeof getDotStripGeometry>[0]) =>
  getDotStripGeometry(input).dots.map((dot) => Math.round(dot.pct));

describe("getDotStripGeometry", () => {
  test("covers the extent of the values, smallest first", () => {
    const result = getDotStripGeometry({ values: [30, null, 10, 20] });

    expect(result.dots.map((dot) => dot.pct)).toEqual([0, 50, 100]);
    expect(result.extent).toEqual([10, 30]);
  });

  test("equal ratios are equal distances on a log scale", () => {
    expect(pcts({ values: [0.1, 1, 10], scale: "log" })).toEqual([0, 50, 100]);
    expect(pcts({ values: [0.1, 1, 10] })).toEqual([0, 9, 100]);
  });

  test("clamps and flags a value past either end", () => {
    const { dots } = getDotStripGeometry({
      values: [5, 15, 25],
      domain: [10, 20],
    });

    expect(dots).toMatchObject([
      { pct: 0, outside: true },
      { pct: 50, outside: false },
      { pct: 100, outside: true },
    ]);
  });

  test("flags zero and less at the start of a log scale", () => {
    const result = getDotStripGeometry({
      values: [-1, 0, 1, 100],
      domain: [0, 100],
      scale: "log",
    });

    expect(result.dots).toMatchObject([
      { pct: 0, outside: true },
      { pct: 0, outside: true },
      { pct: 0, outside: false },
      { pct: 100, outside: false },
    ]);
    expect(result.extent).toEqual([-1, 100]);
  });

  test("centers a single value", () => {
    expect(pcts({ values: [4, 4] })).toEqual([50, 50]);
  });

  test("the marker widens the default domain, not a given one", () => {
    const values = [0, 5];
    expect(getDotStripGeometry({ values, marker: 10 })).toMatchObject({
      markerPct: 100,
      dots: [{ pct: 0 }, { pct: 50 }],
      extent: [0, 5],
    });
    expect(
      getDotStripGeometry({ values, marker: 10, domain: [0, 5] }).markerPct,
    ).toBeNull();
  });

  test("drops ticks outside the domain and repeated ones", () => {
    expect(
      getDotStripGeometry({
        values: [],
        domain: [0, 10],
        ticks: [-5, 0, 5, 5, 20],
      }).ticks,
    ).toEqual([
      { value: 0, pct: 0 },
      { value: 5, pct: 50 },
    ]);
  });

  test("highlights values above the limit, not at it", () => {
    expect(
      getDotStripGeometry({ values: [1, 2, 3], highlightAbove: 2 }).dots.map(
        (dot) => dot.highlighted,
      ),
    ).toEqual([false, false, true]);
  });
});
