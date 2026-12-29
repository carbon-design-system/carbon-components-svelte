// @vitest-environment node
import {
  fitColumns,
  getRowWidth,
  getUnitChartGeometry,
} from "../../../src/viz/utils/unit-chart.js";

type Input = Partial<Parameters<typeof getUnitChartGeometry>[0]>;

/** The number of squares of each path, with the outlines marked. */
const squares = (input: Input) =>
  getUnitChartGeometry({ value: 0, columns: 10, ...input }).paths.map(
    ({ kind, hollow, d }) =>
      `${hollow ? "hollow " : ""}${kind} ${d.split("M").length - 1}`,
  );

describe("getUnitChartGeometry", () => {
  test.each<[string, Input, string[]]>([
    ["no usual number", { value: 40 }, ["usual 40"]],
    ["as many as usual", { value: 28, usual: 28 }, ["usual 28"]],
    ["more", { value: 40, usual: 28 }, ["usual 28", "beyond 12"]],
    ["fewer", { value: 9, usual: 28 }, ["usual 9", "hollow missing 19"]],
    ["usually none", { value: 3, usual: 0 }, ["beyond 3"]],
    ["none", { value: 0, usual: 28 }, ["hollow missing 28"]],
    ["nothing at all", { value: 0 }, []],
    ["some hollow", { value: 40, hollow: 12 }, ["usual 28", "hollow usual 12"]],
    [
      "all hollow",
      { value: 40, usual: 28, hollow: true },
      ["hollow usual 28", "hollow beyond 12"],
    ],
    [
      "hollow on both sides of the usual number",
      { value: 40, usual: 28, hollow: 20 },
      ["usual 20", "hollow usual 8", "hollow beyond 12"],
    ],
    ["more hollow than items", { value: 3, hollow: 9 }, ["hollow usual 3"]],
    [
      "hollow and fewer",
      { value: 5, usual: 7, hollow: 1 },
      ["usual 4", "hollow usual 1", "hollow missing 2"],
    ],
    ["a value that isn't a count", { value: Number.NaN, usual: -4 }, []],
    ["a fraction", { value: 2.9 }, ["usual 2"]],
  ])("%s", (_, input, expected) => {
    expect(squares(input)).toEqual(expected);
  });

  test("leaves a gap after ten squares and ten rows", () => {
    const plain = getUnitChartGeometry({ value: 220, columns: 20 });
    const grouped = getUnitChartGeometry({
      value: 220,
      columns: 20,
      grouped: true,
    });

    expect(plain).toMatchObject({ width: 198, height: 108 });
    expect(grouped).toMatchObject({ width: 200, height: 110 });
    expect(grouped.paths[0].d).toContain("M102 0h");
    expect(grouped.paths[0].d).toContain("M0 102h");
  });
});

describe("fitColumns", () => {
  test("fits what a row of that many squares needs", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      for (const grouped of [false, true]) {
        for (const columns of [1, 10, 11, 64]) {
          const width = getRowWidth(columns, size, grouped);
          expect(fitColumns(width, size, grouped)).toBe(columns);
          if (columns > 1) {
            expect(fitColumns(width - 1, size, grouped)).toBe(columns - 1);
          }
        }
      }
    }
    expect(fitColumns(3)).toBe(1);
  });
});
