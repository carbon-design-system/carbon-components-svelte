import { buildPareto } from "../../../src/viz/ParetoChart/pareto.js";

type Row = [cause: string, count: number | null];

const pareto = (rows: Row[], threshold = 0.8) =>
  buildPareto(rows, { x: (row) => row[0], y: (row) => row[1], threshold });

describe("buildPareto", () => {
  test("sums the rows of a category before it sorts", () => {
    const { causes } = pareto([
      ["a", 3],
      ["b", 4],
      ["a", 3],
    ]);

    expect(
      causes.map(({ category, value, share }) => [category, value, share]),
    ).toEqual([
      ["a", 6, 0.6],
      ["b", 4, 1],
    ]);
  });

  test("leaves out what has no share of the total", () => {
    const { causes } = pareto([
      ["a", 1],
      ["b", 0],
      ["c", null],
      ["d", -2],
    ]);

    expect(causes.map(({ category }) => category)).toEqual(["a"]);
  });

  test("stops at a sum that lands a hair short of the threshold", () => {
    // Their share is 0.7999999999999999.
    const { few } = pareto([
      ["a", 0.6],
      ["b", 0.6],
      ["c", 0.2],
      ["d", 0.1],
    ]);

    expect(few).toEqual(["a", "b"]);
  });
});
