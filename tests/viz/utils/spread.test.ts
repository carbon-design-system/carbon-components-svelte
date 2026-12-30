// @vitest-environment node
import { decimalsOf, summarizeGroups } from "../../../src/viz/utils/spread.js";

describe("decimalsOf", () => {
  test.each([
    [[12, 48], 0],
    [[12, 48.4], 1],
    [[0.1 + 0.2, null], 3],
    [[1234.5678], 2],
    [[0.00042, 0.00051], 5],
    [[1.5e-7], 8],
    [[], 0],
  ])("%j has %i", (values, decimals) => {
    expect(decimalsOf(values)).toBe(decimals);
  });
});

describe("summarizeGroups", () => {
  test("passes the position in the data to an accessor", () => {
    const groups = summarizeGroups(["a", "b", "b"], {
      x: (row) => row,
      y: (_row, i) => i,
    });
    expect(groups.map((group) => group.values)).toEqual([[0], [1, 2]]);
  });
});
