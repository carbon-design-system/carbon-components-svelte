// @vitest-environment node
import {
  formatCellChange,
  formatCellNumber,
} from "../../../src/viz/utils/format-cell.js";

describe("formatCellNumber", () => {
  const percent = { style: "percent" } as const;

  test.each([
    [0, percent, "0%"],
    [0.004, percent, "<1%"],
    [0.006, percent, "1%"],
    [0.0004, { style: "percent", maximumFractionDigits: 1 } as const, "<0.1%"],
    [0.2, (value: number) => `${Math.round(value)} ms`, "<1 ms"],
    [42240, undefined, "42,240"],
    [Number.NaN, undefined, "–"],
  ])("writes %p as the text of its cell", (value, format, expected) => {
    expect(formatCellNumber(value, format, "en")).toBe(expected);
  });
});

describe("formatCellChange", () => {
  test("adds a sign, also to a function's text", () => {
    expect(formatCellChange(3, undefined, "en")).toBe("+3");
    expect(formatCellChange(3, (value) => `${value} ms`)).toBe("+3 ms");
    expect(formatCellChange(null)).toBe("–");
  });
});
