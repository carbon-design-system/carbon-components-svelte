// @vitest-environment node
import { placeQuadrantNames } from "../../../src/viz/Chart/quadrant-names.js";

const NAMES = ["Quiet", "", "Cheap", "Dear"];
const place = (points: { x: number; y: number }[], at = { x: 100, y: 100 }) =>
  placeQuadrantNames(NAMES, {
    plot: { x0: 0, x1: 200, y0: 0, y1: 200 },
    at,
    points,
    widthOf: () => 40,
  });

describe("placeQuadrantNames", () => {
  test("starts in the outer corners, and leaves out an empty name", () => {
    expect(
      place([]).map(({ text, box, anchor }) => [text, box.x, box.y, anchor]),
    ).toEqual([
      ["Quiet", 8, 4, "start"],
      ["Cheap", 8, 182, "start"],
      ["Dear", 152, 182, "end"],
    ]);
  });

  test("moves within its quadrant to cover fewer points", () => {
    const [name] = place([{ x: 20, y: 10 }]);

    expect(name.box).toMatchObject({ x: 52, y: 4 });
    expect(name.covers).toBe(false);
  });

  test("covers the fewest where no place is free", () => {
    const [name] = place(
      Array.from({ length: 400 }, (_, i) => ({
        x: (i % 20) * 5,
        y: Math.floor(i / 20) * 5,
      })),
    );

    expect(name.covers).toBe(true);
  });
});
