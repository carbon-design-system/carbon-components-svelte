import {
  isInside,
  layoutAxes,
  leastWidth,
  lonePoints,
  moveEnd,
  nearestLine,
  readMeasures,
  rowPoints,
} from "carbon-components-svelte/viz/ParallelCoordinates/parallel-geometry.js";

const rows = [
  { price: 3, days: 2 },
  { price: 17, days: null },
  { price: 40, days: 8 },
];
const measures = readMeasures(rows, [
  { key: "price", domain: [0, 20] },
  "days",
]);
const axes = layoutAxes(measures, { width: 201, top: 0, bottom: 100 });

describe("parallel geometry", () => {
  it("has a round scale of the values, or the given one", () => {
    expect(measures[0].domain).toEqual([0, 20]);
    expect(measures[1].domain).toEqual([2, 8]);
    expect(readMeasures([], ["days"])[0].domain).toEqual([0, 1]);
  });

  it("puts a value past its axis at the end, and a missing one nowhere", () => {
    expect(rowPoints(measures, axes, 2)).toEqual([
      { x: 0.5, y: 0 },
      { x: 200.5, y: 0 },
    ]);
    expect(rowPoints(measures, axes, 1)[1]).toBeNull();
  });

  it("counts a value past the end in a range up to the end", () => {
    const inside = (range: [number, number]) =>
      rows.map((_, i) => isInside(measures, { price: range }, i));
    expect(inside([10, 20])).toEqual([false, true, true]);
    expect(inside([10, 18])).toEqual([false, true, false]);
    // Also when it is given the wrong way around.
    expect(inside([20, 10])).toEqual([false, true, true]);
  });

  it("needs room for the texts of two axes side by side", () => {
    // Whole at the edge, half in the middle.
    expect(leastWidth([100, 60, 20])).toBe(2 * (100 + 12 + 30));
    expect(leastWidth([100])).toBe(0);
  });

  it("moves an end in round steps, and takes the other end along", () => {
    expect(moveEnd([0, 10], undefined, 1, 7.123)).toEqual([0, 7.1]);
    expect(moveEnd([0, 10], [2, 5], 0, 6)).toEqual([6, 6]);
    expect(moveEnd([0, 10], [2, 5], 1, 1)).toEqual([1, 1]);
    expect(moveEnd([0, 10], [0, 5], 1, 40)).toBeNull();
    // An axis from high to low.
    expect(moveEnd([10, 0], undefined, 0, 3)).toEqual([3, 10]);
  });

  it("finds the line under the pointer, between two axes", () => {
    const lines = rows.map((_, i) => rowPoints(measures, axes, i));
    // Halfway from 85 to 100.
    expect(nearestLine(lines, axes, 100, 90)).toBe(0);
    expect(nearestLine(lines, axes, 100, 5)).toBe(2);
    expect(nearestLine(lines, axes, 100, 50)).toBe(-1);
  });

  it("finds a point without a line only from near", () => {
    const point = { x: 100, y: 50 };
    expect(lonePoints([null, point, null])).toEqual([point]);
    expect(lonePoints([point, point, null])).toEqual([]);
    const three = [{ x: 0 }, { x: 100 }, { x: 200 }];
    const lines = [[null, point, null]];
    expect(nearestLine(lines, three, 92, 55)).toBe(0);
    expect(nearestLine(lines, three, 60, 50)).toBe(-1);
  });
});
