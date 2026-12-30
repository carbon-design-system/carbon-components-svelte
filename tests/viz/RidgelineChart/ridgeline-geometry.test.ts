// @vitest-environment node
import {
  measureRidges,
  placeRidges,
} from "../../../src/viz/RidgelineChart/ridgeline-geometry.js";

type Row = { key: string; value: number | null };

const rows = (groups: Record<string, ReadonlyArray<number | null>>): Row[] =>
  Object.entries(groups).flatMap(([key, values]) =>
    values.map((value) => ({ key, value })),
  );
const measure = (
  groups: Record<string, ReadonlyArray<number | null>>,
  bandwidth?: number,
) =>
  measureRidges(rows(groups), {
    x: (row) => row.value,
    series: (row) => row.key,
    order: "none",
    bandwidth,
  });

describe("measureRidges", () => {
  test("stops at zero when no value is below it, and passes it when one is", () => {
    expect(measure({ a: [0.5, 1, 4, 9] }).domain[0]).toBe(0);
    expect(measure({ a: [-0.5, 1, 4, 9] }).domain[0]).toBeLessThan(-0.5);
    expect(measure({ a: [-9, -4, -1, -0.5] }).domain[1]).toBe(0);
  });

  test("draws a narrow group higher than a wide one", () => {
    const { ridges, top } = measure({
      narrow: [49, 50, 50, 50, 51],
      wide: [20, 40, 50, 60, 80],
    });
    const highest = ridges.map(({ points }) =>
      Math.max(...points.map((point) => point.y)),
    );
    expect(highest[0]).toBe(top);
    expect(highest[1]).toBeLessThan(top / 2);
  });

  test("draws fewer than five values as dots, which set no height", () => {
    const wide = [20, 40, 50, 60, 80];
    const alone = measure({ wide }, 4);
    const both = measure({ wide, few: [50, 50, 50, 50] }, 4);

    expect(both.top).toBe(alone.top);
    expect(both.ridges[1]).toMatchObject({
      points: [],
      dots: [50, 50, 50, 50],
      median: 50,
      peak: null,
    });
  });

  test.each([
    ["one value", { a: [5] }],
    ["equal values", { a: [5, 5, 5, 5, 5], b: [5] }],
    ["zeros", { a: [0, 0, 0, 0, 0] }],
  ])("draws %s", (_, groups) => {
    const measured = measure(groups);
    const placed = placeRidges(measured, {
      width: 200,
      rowHeight: 30,
      overlap: 0.5,
    });
    expect(measured.domain[1]).toBeGreaterThan(measured.domain[0]);
    for (const { line, dots } of placed) {
      expect(`${line}${dots.map(({ x }) => x)}`).not.toMatch(/NaN|Infinity|^$/);
    }
  });

  test("passes the position in the data to an accessor", () => {
    const { ridges } = measureRidges(rows({ a: [1, 2], b: [3, 4] }), {
      x: (_row, i) => i,
      series: (row) => row.key,
      order: "none",
    });
    expect(ridges.map((ridge) => ridge.median)).toEqual([0.5, 2.5]);
  });
});

describe("placeRidges", () => {
  test("draws no curve along the baseline between two peaks", () => {
    const peaks = [10, 10, 10, 90, 90, 90];
    const [{ line }] = placeRidges(measure({ a: peaks }, 2), {
      width: 400,
      rowHeight: 40,
      overlap: 0,
    });
    expect(line.match(/M/g)).toHaveLength(2);
  });

  test("ends the median line on the curve", () => {
    const measured = measure({ a: [10, 20, 30, 40, 50] }, 5);
    const [{ line, median, y }] = placeRidges(measured, {
      width: 400,
      rowHeight: 40,
      overlap: 1,
    });
    expect(median?.x).toBeGreaterThan(0);
    const points = line
      .slice(1)
      .split("L")
      .map((point) => point.split(",").map(Number));
    const near = points
      .filter(([x]) => Math.abs(x - (median?.x ?? 0)) < 8)
      .map(([, at]) => at);
    expect(median?.y).toBeGreaterThanOrEqual(Math.min(...near));
    expect(median?.y).toBeLessThanOrEqual(Math.max(...near));
    expect(y).toBe(80);
  });
});
