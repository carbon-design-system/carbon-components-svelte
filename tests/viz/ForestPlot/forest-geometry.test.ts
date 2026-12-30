// @vitest-environment node
import {
  placeForest,
  readForest,
} from "../../../src/viz/ForestPlot/forest-geometry.js";

type Row = { estimate: number; lo?: number; hi?: number; weight?: number };

const read = (rows: Row[], nullValue?: number) =>
  readForest(rows, {
    label: (_, i) => i,
    estimate: (row) => row.estimate,
    lo: (row) => row.lo,
    hi: (row) => row.hi,
    weight: (row) => row.weight,
    nullValue,
  });
const place = (
  rows: Row[],
  options: Partial<Parameters<typeof placeForest>[1]> = {},
) =>
  placeForest(read(rows, options.nullValue), {
    overall: null,
    scale: "linear",
    width: 300,
    rowHeight: 30,
    ...options,
  });

describe("readForest", () => {
  test("needs only the end that leaves the value of no effect out", () => {
    expect(
      read(
        [
          { estimate: 3, lo: 1 },
          { estimate: 3, hi: 5 },
        ],
        0,
      ).map((row) => row.clear),
    ).toEqual([true, false]);
  });
});

describe("placeForest", () => {
  test("keeps the value of no effect in the plot", () => {
    const { nullX } = place([{ estimate: 8, lo: 7, hi: 9 }], { nullValue: 0 });
    expect(nullX).toBe(0);
  });

  test("puts half and twice at the same distance on a log scale, from tick to tick", () => {
    const { rows, nullX, ticks } = place([{ estimate: 0.5 }, { estimate: 2 }], {
      nullValue: 1,
      scale: "log",
    });
    expect(ticks.map((tick) => tick.value)).toEqual([0.5, 1, 2]);
    expect((nullX ?? 0) - rows[0].x).toBeCloseTo(rows[1].x - (nullX ?? 0));
  });

  test("is linear where a log scale can't show a value", () => {
    const { rows } = place([{ estimate: -1 }, { estimate: 1 }], {
      scale: "log",
    });
    expect(rows.every((row) => Number.isFinite(row.x))).toBe(true);
  });

  test("gives a marker of four times the weight twice the side", () => {
    const [light, heavy] = place([
      { estimate: 1, weight: 100 },
      { estimate: 2, weight: 400 },
    ]).rows;
    expect(heavy.size / light.size).toBeCloseTo(2);
  });

  test.each([
    [{ estimate: 0 }, "linear"],
    [{ estimate: 3 }, "log"],
  ] as const)("places a single estimate %j on a %s scale", (row, scale) => {
    const { rows, ticks } = place([row], { scale });
    expect(rows[0].x).toBeGreaterThanOrEqual(0);
    expect(rows[0].x).toBeLessThanOrEqual(300);
    expect(ticks.length).toBeGreaterThan(1);
  });
});
