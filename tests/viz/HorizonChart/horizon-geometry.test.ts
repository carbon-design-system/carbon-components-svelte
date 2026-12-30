// @vitest-environment node
import {
  foldSeries,
  readHorizon,
} from "../../../src/viz/HorizonChart/horizon-geometry.js";

type Row = { key: string; x: number; y: number | null };

const read = (rows: Row[], bands = 2, max?: number) =>
  readHorizon(rows, {
    x: (row) => row.x,
    y: (row) => row.y,
    series: (row) => row.key,
    bands,
    max,
  });

/** Where the line of a path passes the bottom of a row of 10. */
const crossings = (d: string) => {
  const points = d
    .slice(1, -1)
    .split("L")
    .map((point) => point.split(",").map(Number));
  return points.slice(1, -2).flatMap(([x1, y1], i) => {
    const [x0, y0] = points[i];
    return y0 > 10 === y1 > 10
      ? []
      : [x0 + ((10 - y0) / (y1 - y0)) * (x1 - x0)];
  });
};

describe("readHorizon", () => {
  test("orders each series by x and lists every x once", () => {
    const { series, xs, domain } = read([
      { key: "a", x: 3, y: 1 },
      { key: "a", x: 1, y: 2 },
      { key: "b", x: 2, y: 3 },
      { key: "b", x: 3, y: null },
    ]);
    expect(series.map((entry) => entry.ys)).toEqual([
      [2, 1],
      [3, Number.NaN],
    ]);
    expect(xs).toEqual([1, 2, 3]);
    expect(domain).toEqual([1, 3]);
  });

  test("rounds the top up, and keeps a fixed one", () => {
    const rows = [{ key: "a", x: 0, y: -87 }];
    expect(read(rows)).toMatchObject({ top: 100, signed: true });
    expect(read(rows, 2, 60).top).toBe(60);
  });
});

describe("foldSeries", () => {
  const fold = (ys: (number | null)[], bands = 2) => {
    const { series } = read(
      ys.map((y, x) => ({ key: "a", x, y })),
      bands,
    );
    return foldSeries(series[0], {
      top: 100,
      bands,
      height: 10,
      map: (x) => x * 100,
    });
  };

  test("starts a layer where the line reaches it, not at the point before", () => {
    const [first, second] = fold([0, 100]);
    expect(first.level).toBe(1);
    expect(second.level).toBe(2);
    expect(crossings(second.d)).toEqual([50]);
  });

  test("turns from one side of zero to the other where the line crosses it", () => {
    const layers = fold([25, -75]);
    expect(layers.map(({ level }) => level)).toEqual([1, -1, -2]);
    expect(crossings(layers[0].d)).toEqual([25]);
    expect(crossings(layers[1].d)).toEqual([25]);
  });

  test("leaves a gap at a missing value", () => {
    const [layer] = fold([10, 20, null, 20, 10]);
    expect(layer.d.match(/M/g)).toHaveLength(2);
  });
});
