import { sequentialColor } from "../../../src/viz/utils/color-scale.js";

describe("sequentialColor", () => {
  test("0 maps to step 01", () => {
    expect(sequentialColor(0)).toBe("var(--cds-viz-seq-blue-01)");
  });

  test("1 maps to step 11", () => {
    expect(sequentialColor(1)).toBe("var(--cds-viz-seq-blue-11)");
  });

  test("clamps values above 1 and below 0", () => {
    expect(sequentialColor(2)).toBe(sequentialColor(1));
    expect(sequentialColor(-5)).toBe(sequentialColor(0));
  });

  test("a non-finite t returns 'transparent'", () => {
    expect(sequentialColor(Number.NaN)).toBe("transparent");
  });

  test("accepts a hue param", () => {
    expect(sequentialColor(0, "teal")).toBe("var(--cds-viz-seq-teal-01)");
  });

  test("minStep: 2 makes t=0 map to step 02, and t=1 still map to 11", () => {
    expect(sequentialColor(0, "blue", { minStep: 2 })).toBe(
      "var(--cds-viz-seq-blue-02)",
    );
    expect(sequentialColor(1, "blue", { minStep: 2 })).toBe(
      "var(--cds-viz-seq-blue-11)",
    );
  });
});
