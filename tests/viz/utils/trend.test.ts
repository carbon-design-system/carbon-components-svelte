// @vitest-environment node
import { fitLine } from "../../../src/viz/utils/trend.js";

describe("fitLine", () => {
  test("finds the line that points lie on, past what is missing", () => {
    const fit = fitLine([1, 2, 3, 4], [3, 5, Number.NaN, 9]);

    expect(fit?.slope).toBeCloseTo(2);
    expect(fit?.intercept).toBeCloseTo(1);
    expect(fit?.r2).toBeCloseTo(1);
    expect([fit?.from, fit?.to]).toEqual([1, 4]);
  });

  test("explains little of points that follow no line", () => {
    expect(fitLine([1, 2, 3, 4], [1, 9, 9, 1])?.r2).toBeCloseTo(0);
  });

  test("needs three points and more than one x", () => {
    expect(fitLine([1, 2], [1, 2])).toBeNull();
    expect(fitLine([1, 1, 1], [1, 2, 3])).toBeNull();
  });
});
