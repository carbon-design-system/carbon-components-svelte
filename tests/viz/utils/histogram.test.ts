// @vitest-environment node
import { getHistogramGeometry } from "../../../src/viz/utils/histogram.js";

const bins = [
  { x0: 0, x1: 10, count: 2 },
  { x0: 10, x1: 20, count: 8 },
  { x0: 20, x1: 30, count: 4 },
  { x0: 30, x1: 40, count: 0 },
];

describe("getHistogramGeometry", () => {
  test("sizes bars against the fullest bin", () => {
    const result = getHistogramGeometry(bins);

    expect(result.bars.map((bar) => bar.pct)).toEqual([25, 100, 50, 0]);
    expect(result.domain).toEqual([0, 40]);
    expect(result.markers).toEqual([]);
    expect(result.bars.some((bar) => bar.marked)).toBe(false);
  });

  test("places the marker and flags the bin that holds it", () => {
    const result = getHistogramGeometry(bins, 25);

    expect(result.markers).toEqual([62.5]);
    expect(result.bars.map((bar) => bar.marked)).toEqual([
      false,
      false,
      true,
      false,
    ]);
  });

  test("puts a marker on an edge into the upper bin", () => {
    expect(getHistogramGeometry(bins, 20).bars[2].marked).toBe(true);
  });

  test("clamps a marker outside the domain to the end bin", () => {
    const below = getHistogramGeometry(bins, -5);
    expect(below.markers).toEqual([0]);
    expect(below.bars[0].marked).toBe(true);

    const above = getHistogramGeometry(bins, 99);
    expect(above.markers).toEqual([100]);
    expect(above.bars[3].marked).toBe(true);
  });

  test.each([
    [
      "the bins it overlaps, and not those it touches",
      [10, 25],
      [25, 62.5],
      [1, 2],
    ],
    [
      "the same with its ends the other way around",
      [25, 10],
      [25, 62.5],
      [1, 2],
    ],
    ["all from an open end on", [20, null], [50], [2, 3]],
    ["all up to one", [null, 5], [12.5], [0]],
    ["one value as a marker", [25, 25], [62.5], [2]],
    ["nothing outside the domain", [50, 90], [100, 100], []],
    ["the last bin from its upper end on", [40, null], [100], [3]],
    ["the first bin up to its lower end", [null, 0], [0], [0]],
    ["nothing when both ends are open", [null, null], [], []],
  ] as const)("a range marks %s", (_, range, markers, marked) => {
    const result = getHistogramGeometry(bins, range);
    expect(result.markers).toEqual([...markers]);
    expect(
      result.bars.filter((bar) => bar.marked).map(({ index }) => index),
    ).toEqual([...marked]);
  });

  test.each([[[5, 10]], [[0, 5]]] as const)(
    "the range %j marks the one bin of equal values",
    (range) => {
      const [bar] = getHistogramGeometry(
        [{ x0: 5, x1: 5, count: 3 }],
        range,
      ).bars;
      expect(bar.marked).toBe(true);
    },
  );

  test("handles no bins and a zero-width domain", () => {
    expect(getHistogramGeometry([], 5)).toEqual({
      bars: [],
      domain: [0, 0],
      markers: [],
    });
    expect(
      getHistogramGeometry([{ x0: 5, x1: 5, count: 3 }], 5).markers,
    ).toEqual([50]);
  });
});
