import { dotAt, layoutHive } from "../../../src/viz/HivePlot/hive-geometry.js";

const groups = ["Suppliers", "Parts", "Pumps"];
const node = (group: string, count: number, position = Number.NaN) => ({
  group,
  links: Array.from({ length: count }),
  position,
});
const nodes = [
  node("Suppliers", 1),
  node("Suppliers", 4),
  node("Suppliers", 2),
  node("Parts", 1),
  node("Pumps", 1),
];
const widthOf = { name: (name: string) => name.length * 7, count: () => 12 };
const at = (width: number, list = nodes) =>
  layoutHive(groups, list, { width, diameter: 280, links: [], widthOf });

describe("layoutHive", () => {
  test("puts the node with the most links the furthest out", () => {
    const { nodes: places, axes } = at(600);
    expect(places.slice(0, 3).map(({ out }) => out)).toEqual([28, 140, 84]);
    expect(places[1].x).toBeCloseTo(0);
    expect(places[1].y).toBe(axes[0].y2);
    expect(axes.map(({ count }) => count)).toEqual([3, 1, 1]);
  });

  test("puts nodes at their number when all of an axis have one", () => {
    const outs = at(600, [
      node("Parts", 9, 0),
      node("Parts", 1, 10),
      node("Parts", 1, 5),
      node("Pumps", 5, 3),
      node("Pumps", 1),
    ]).nodes.map(({ out }) => out);
    expect(outs).toEqual([28, 140, 84, 140, 28]);
  });

  test("makes the axes shorter, then drops the counts, then cuts the names", () => {
    const names = (width: number) => at(width).axes.map(({ label }) => label);
    expect(at(600)).toMatchObject({ hasCounts: true });
    expect(at(290).hasCounts).toBe(true);
    expect(Math.abs(at(290).axes[0].y2)).toBeLessThan(140);
    expect(at(260).hasCounts).toBe(false);
    expect(names(260).map(({ lines }) => lines.join(" "))).toEqual(groups);
    expect(names(150).some(({ lines }) => lines[0].endsWith("…"))).toBe(true);
    for (const width of [150, 260, 290, 600]) {
      const { cx, hasCounts } = at(width);
      for (const { lines, x, anchor } of names(width)) {
        if (anchor === "middle") continue;
        const wide = widthOf.name(lines[0]) + (hasCounts ? 12 : 0);
        expect(Math.abs(x) + wide).toBeLessThanOrEqual(cx + 1);
      }
    }
  });

  test("breaks a long name in two lines before the axes get short", () => {
    const { axes } = layoutHive(["Top", "Seal rings and paint", "Pumps"], [], {
      width: 260,
      diameter: 280,
      links: [],
      widthOf,
    });
    expect(axes[1].label.lines).toEqual(["Seal rings", "and paint"]);
    expect(Math.abs(axes[0].y2)).toBeGreaterThan(56);
  });

  test("draws smaller dots on a full axis, so they don't touch", () => {
    const { dot, nodes: places } = at(
      600,
      Array.from({ length: 20 }, (_, i) => node("Parts", i)),
    );
    expect(dot).toBeLessThan(5);
    expect(places[1].out - places[0].out).toBeGreaterThan(2 * dot);
  });

  test("keeps an axis without nodes", () => {
    expect(at(600, []).axes.map(({ count }) => count)).toEqual([0, 0, 0]);
  });
});

test("bends a link between two axes that face each other, inside the width", () => {
  const { cx, paths } = layoutHive(
    ["Up", "Down"],
    [node("Up", 1), node("Up", 2), node("Down", 1)],
    {
      width: 600,
      diameter: 280,
      links: [
        { source: 1, target: 2 },
        { source: 0, target: 1 },
        { source: 0, target: 0 },
      ],
      widthOf,
    },
  );
  const [between, along, loop] = paths.map((path) =>
    (path.match(/-?[\d.]+/g) ?? []).map(Number),
  );
  // A curve with one handle gets half as far as that, from ends at 0.
  expect(Math.abs(between[2]) / 2).toBeGreaterThan(30);
  expect(Math.abs(between[2]) / 2).toBeLessThan(cx);
  expect(Math.abs(along[2]) / 2).toBeLessThan(cx);
  // And one with two gets three quarters as far.
  expect(Math.abs(loop[2]) * 0.75).toBeLessThan(cx);
});

test("dotAt takes the nearest dot, but none from far away", () => {
  const dots = [
    { x: 0, y: 0 },
    { x: 12, y: 0 },
  ];
  expect(dotAt(dots, 5, 2)).toBe(0);
  expect(dotAt(dots, 7, 2)).toBe(1);
  expect(dotAt(dots, 0, 40)).toBe(-1);
});
