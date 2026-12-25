import type { BarRect } from "../../../src/viz/Chart/bar-geometry.js";
import { layoutBarLabels } from "../../../src/viz/Chart/bar-labels.js";

const bar = (over: Partial<BarRect>): BarRect => ({
  key: "a:0",
  series: "a",
  index: 0,
  slot: 0,
  x: 100,
  y: 100,
  width: 60,
  height: 60,
  color: "red",
  datum: {},
  value: 10,
  ...over,
});
const options = {
  mode: "grouped" as const,
  where: "outside" as const,
  horizontal: false,
  room: { x0: 40, x1: 400, y0: 0, y1: 300 },
  write: String,
};

describe("layoutBarLabels", () => {
  test("puts a label past the end of its bar, on the side of its sign", () => {
    const [up, down] = layoutBarLabels(
      [bar({}), bar({ key: "a:1", x: 200, value: -10 })],
      options,
    );
    expect(up.y + up.height).toBeLessThan(100);
    expect(down.y).toBeGreaterThan(160);

    const [right, left] = layoutBarLabels(
      [bar({}), bar({ key: "a:1", y: 200, value: -10 })],
      { ...options, horizontal: true },
    );
    expect(right.x).toBeGreaterThan(160);
    expect(left.x + left.width).toBeLessThan(100);
  });

  test("puts a negative label over the baseline where the axis would cross it", () => {
    const [row] = layoutBarLabels([bar({ x: 45, value: -10 })], {
      ...options,
      horizontal: true,
    });
    expect(row.x).toBeGreaterThan(105);

    const [column] = layoutBarLabels([bar({ y: 235, value: -10 })], options);
    expect(column.y + column.height).toBeLessThan(235);
  });

  test("moves a label inside where the chart ends, and drops it from a sliver", () => {
    const end = { x: 330, value: 10 };
    const horizontal = { ...options, horizontal: true };
    const [row] = layoutBarLabels([bar(end)], horizontal);
    expect(row.inside).toBe(true);
    expect(row.x + row.width).toBeLessThan(390);

    expect(layoutBarLabels([bar({ ...end, height: 8 })], horizontal)).toEqual(
      [],
    );
  });

  test("drops the later of two labels that would touch", () => {
    const labels = layoutBarLabels(
      [bar({ width: 10 }), bar({ key: "a:1", x: 111, width: 10 })],
      options,
    );
    expect(labels.map((label) => label.key)).toEqual(["a:0"]);
  });
});
