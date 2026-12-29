// @vitest-environment node
import { bin } from "../../../src/viz/utils/bin.js";
import {
  getLimitScale,
  nearestEdge,
  toShare,
} from "../../../src/viz/utils/limit-scale.js";

describe("getLimitScale", () => {
  test("sorts the bins and fills a gap with an empty cell", () => {
    const scale = getLimitScale([
      { x0: 40, x1: 50, count: 7 },
      { x0: 0, x1: 10, count: 2 },
      { x0: 10, x1: 20, count: 5 },
    ]);

    expect(scale.edges).toEqual([0, 10, 20, 40, 50]);
    expect(scale.cells).toEqual([
      { x0: 0, count: 2 },
      { x0: 10, count: 5 },
      { x0: 20, count: 0 },
      { x0: 40, count: 7 },
    ]);
  });

  test("has one edge when every value is the same", () => {
    expect(getLimitScale(bin([5, 5, 5]))).toEqual({
      edges: [5],
      cells: [{ x0: 5, count: 3 }],
    });
  });

  test("has nothing without bins", () => {
    expect(getLimitScale([])).toEqual({ edges: [], cells: [] });
  });
});

describe("toShare", () => {
  const edges = [1, 10, 1000];

  test("gives each cell the same width, whatever it covers", () => {
    expect(toShare(edges, 1)).toBe(0);
    expect(toShare(edges, 10)).toBe(0.5);
    expect(toShare(edges, 505)).toBe(0.75);
    expect(toShare(edges, 1000)).toBe(1);
  });

  test("has no place past either end", () => {
    expect(toShare(edges, 0)).toBeNull();
    expect(toShare(edges, 1001)).toBeNull();
    expect(toShare(edges, Number.NaN)).toBeNull();
    expect(toShare([], 1)).toBeNull();
  });
});

test("nearestEdge falls back to the first edge", () => {
  expect(nearestEdge([1, 10, 100], 40)).toBe(1);
  expect(nearestEdge([1, 10, 100], 5000)).toBe(2);
  expect(nearestEdge([1, 10, 100], undefined)).toBe(0);
});

test("an open last bin keeps its end", () => {
  const edges = [0, 100, Number.POSITIVE_INFINITY];
  expect(nearestEdge(edges, Number.POSITIVE_INFINITY)).toBe(2);
  expect(nearestEdge(edges, 5000)).toBe(1);
  expect(nearestEdge([0, 100], Number.POSITIVE_INFINITY)).toBe(1);
  expect(toShare(edges, 5000)).toBe(0.5);
  expect(toShare(edges, Number.POSITIVE_INFINITY)).toBe(1);
});
