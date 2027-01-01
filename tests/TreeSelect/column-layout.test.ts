import {
  columnLayout,
  menuBox,
} from "carbon-components-svelte/TreeSelect/column-layout.js";
import { firstFittingName } from "carbon-components-svelte/TreeSelect/fit-path.js";

const field = (left: number, width: number, top = 100) => ({
  left,
  right: left + width,
  top,
  bottom: top + 40,
});
const measure = (
  box: ReturnType<typeof field>,
  width = 1200,
  options: { rtl?: boolean; height?: number } = {},
) =>
  columnLayout({
    field: box,
    viewport: { width, height: options.height ?? 900 },
    rtl: options.rtl ?? false,
    rowHeight: 40,
  });

describe("columnLayout", () => {
  test("columns of about 240px share the width of the field", () => {
    expect(measure(field(0, 672)).columnWidth).toBe(224);
    expect(measure(field(0, 400)).columnWidth).toBe(200);
    expect(measure(field(0, 360)).columnWidth).toBe(180);
    expect(measure(field(0, 359)).columnWidth).toBe(359);
  });

  test("a field as wide as its text has columns of their own width", () => {
    const layout = columnLayout({
      field: field(16, 90),
      viewport: { width: 1200, height: 900 },
      rtl: false,
      rowHeight: 40,
      fitsField: false,
    });
    expect(menuBox(layout, 3)).toEqual({ width: 720, shift: 0 });
  });

  test("the window decides whether there are columns, not the field", () => {
    expect(measure(field(0, 288), 1200).fits).toBe(true);
    expect(measure(field(16, 288), 608).fits).toBe(true);
    expect(measure(field(16, 288), 607).fits).toBe(false);
    expect(measure(field(16, 358), 390).fits).toBe(false);
    // Two columns of 199px would fit.
    expect(measure(field(16, 398), 430).fits).toBe(false);
    expect(measure(field(16, 400), 448).fits).toBe(true);
  });

  test("a low window makes the menu lower, on the side with more room", () => {
    expect(measure(field(0, 672)).height).toBe(340);
    expect(measure(field(0, 672, 100), 1200, { height: 400 }).height).toBe(244);
    expect(measure(field(0, 672, 300), 1200, { height: 400 }).height).toBe(284);
  });
});

describe("menuBox", () => {
  test("grows past the field, and stays on it with fewer columns", () => {
    const layout = measure(field(100, 672));
    expect(menuBox(layout, 1)).toEqual({ width: 672, shift: 0 });
    expect(menuBox(layout, 4)).toEqual({ width: 896, shift: 0 });
  });

  test("moves toward the start of the line, then stops growing", () => {
    // The field ends 16px from the edge of a 760px window.
    const layout = measure(field(296, 448), 760);
    expect(menuBox(layout, 3)).toEqual({ width: 672, shift: -224 });
    expect(menuBox(layout, 4)).toEqual({ width: 728, shift: -280 });
    const mirrored = measure(field(16, 448), 760, { rtl: true });
    expect(menuBox(mirrored, 4)).toEqual({ width: 728, shift: -280 });
  });
});

describe("firstFittingName", () => {
  const names = ["Brakes", "Discs", "Pads", "Front axle"];
  const length = (text: string) => text.length;

  test("whole names go from the start", () => {
    expect(firstFittingName(names, 100, length)).toBe(0);
    expect(firstFittingName(names, 30, length)).toBe(1);
    expect(firstFittingName(names, 22, length)).toBe(2);
    expect(firstFittingName(names, 5, length)).toBe(3);
  });
});
