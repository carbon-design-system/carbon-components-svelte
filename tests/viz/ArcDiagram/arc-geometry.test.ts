import {
  layoutArcs,
  orderNodes,
} from "../../../src/viz/ArcDiagram/arc-geometry.js";

const links = [
  { source: 0, target: 1 },
  { source: 1, target: 2 },
  { source: 0, target: 4 },
  { source: 4, target: 1 },
];
const options = {
  names: ["Aaaaa", "Bbbbb", "Ccccc", "Ddddd", "Eeeee"],
  widthOf: (text: string) => text.length * 8,
  directed: true,
  width: 600,
  height: 0,
};
/** The two ends of an arc, and how high it stands. */
const read = (path: string) => {
  const [x0, y0, , rise, , , sweep, x1, y1] = (
    path.match(/-?[\d.]+/g) ?? []
  ).map(Number);
  return { x0, y0, rise, sweep, x1, y1 };
};

test("orderNodes keeps the order inside a group, and of equal nodes", () => {
  const node = (id: string, group: string, count: number) => ({
    id,
    group,
    links: Array.from({ length: count }),
  });
  const nodes = [node("a", "x", 1), node("b", "y", 3), node("c", "x", 3)];
  const ids = (sort: "none" | "group" | "degree") =>
    orderNodes(nodes, sort).map(({ id }) => id);
  expect(ids("none")).toEqual(["a", "b", "c"]);
  expect(ids("group")).toEqual(["a", "c", "b"]);
  expect(ids("degree")).toEqual(["b", "c", "a"]);
});

describe("layoutArcs", () => {
  test("draws a link back under the line, past the names", () => {
    const { line, nodes, paths } = layoutArcs(links, options);
    const forth = read(paths[0]);
    const back = read(paths[3]);
    expect([forth.x0, forth.x1]).toEqual([nodes[0].x, nodes[1].x]);
    expect(forth.y0).toBe(line);
    expect(back.y0).toBeGreaterThan(line + 20);
    expect(back.sweep).not.toBe(forth.sweep);
  });

  test("flattens the arcs of a side alike, inside the height", () => {
    const { height, line, paths } = layoutArcs(links, {
      ...options,
      width: 1200,
    });
    const [short, , long, back] = paths.map(read);
    expect(long.rise).toBe(96);
    expect(long.rise / short.rise).toBeCloseTo(4, 1);
    expect(line - long.rise).toBeGreaterThanOrEqual(0);
    expect(back.y0 + back.rise).toBeLessThanOrEqual(height);
  });

  test("runs from top to bottom when the names have no room side by side", () => {
    expect(layoutArcs(links, { ...options, width: 260 }).isUpright).toBe(false);
    const { isUpright, nodes, paths, height } = layoutArcs(links, {
      ...options,
      width: 180,
    });
    expect(isUpright).toBe(true);
    expect(new Set(nodes.map(({ x }) => x)).size).toBe(1);
    expect(height).toBeGreaterThan(nodes[4].y);
    const back = read(paths[3]);
    // In an upright arc the first radius goes across.
    const across = Number(paths[3].match(/A([\d.]+)/)?.[1]);
    expect(back.x0 + across).toBeLessThanOrEqual(180);
  });

  test("breaks a long name beside an upright line in two, then cuts it", () => {
    const at = (width: number) =>
      layoutArcs(links, {
        ...options,
        names: ["Seal ring damaged on arrival", ...options.names.slice(1)],
        width,
      });
    const [wide, narrow] = [at(320), at(200)];
    expect(wide.nodes[0].lines).toEqual(["Seal ring damaged", "on arrival"]);
    expect(wide.nodes[1].y - wide.nodes[0].y).toBeGreaterThanOrEqual(32);
    expect(narrow.nodes[0].lines).toEqual(["Seal ring", "damaged on…"]);
    expect(narrow.nameRoom).toBeLessThanOrEqual(90);
  });

  test("draws one node, and a node linked to itself", () => {
    const { nodes, paths } = layoutArcs([{ source: 0, target: 0 }], {
      ...options,
      names: ["Aaaaa"],
    });
    expect(nodes[0].x).toBe(300);
    // From the dot over it and back, inside the height.
    const [x0, y0, , top, , , x1, y1] = (paths[0].match(/-?[\d.]+/g) ?? []).map(
      Number,
    );
    expect([x1, y1]).toEqual([x0, y0]);
    expect(top).toBeLessThan(y0 - 16);
    expect(y0 - (y0 - top) * 0.75).toBeGreaterThanOrEqual(0);
  });
});
