import { buildPack } from "../../../src/viz/CirclePackChart/pack-geometry.js";

type Row = { team: string; service: string; cost: number };

const rows: Row[] = [
  { team: "Platform", service: "compute", cost: 40 },
  { team: "Platform", service: "storage", cost: 10 },
  { team: "Data", service: "warehouse", cost: 30 },
  { team: "Web", service: "cdn", cost: 5 },
];
const options = {
  value: (row: Row) => row.cost,
  label: (row: Row) => row.service,
  group: (row: Row) => row.team,
  side: 300,
};
type Circle = { cx: number; cy: number; r: number };
const between = (a: Circle, b: Circle) => Math.hypot(a.cx - b.cx, a.cy - b.cy);

describe("buildPack", () => {
  test("gives a circle an area that follows its value", () => {
    const [compute, storage] = buildPack(rows, options).circles;
    expect(compute.r / storage.r).toBeCloseTo(2);
  });

  test("keeps the circles in their ring, and the rings in the square", () => {
    const { rings, circles } = buildPack(rows, options);
    for (const circle of circles) {
      const ring = rings.find(({ key }) => key === circle.group) as Circle;
      expect(between(circle, ring) + circle.r).toBeLessThan(ring.r);
    }
    const middle = { cx: 150, cy: 150, r: 0 };
    for (const ring of rings)
      expect(between(ring, middle) + ring.r).toBeLessThanOrEqual(150);
  });

  test("leaves a few pixels between circles, at any size", () => {
    for (const side of [120, 600]) {
      const [compute, storage] = buildPack(rows, { ...options, side }).circles;
      const gap = between(compute, storage) - compute.r - storage.r;
      expect(gap).toBeGreaterThan(2);
      expect(gap).toBeLessThan(4);
    }
  });

  test("packs all circles together without groups", () => {
    const { rings, circles } = buildPack(rows, {
      ...options,
      group: undefined,
    });
    expect(rings).toEqual([]);
    expect(circles.map((circle) => circle.id)).toEqual([
      "compute",
      "warehouse",
      "storage",
      "cdn",
    ]);
  });
});
