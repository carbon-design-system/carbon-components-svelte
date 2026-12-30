import { layoutOrg } from "../../../src/viz/OrgChart/org-geometry.js";
import { foldTree } from "../../../src/viz/utils/fold-tree.js";

type Row = { id: string; lead?: string };
const data: Row[] = [
  { id: "top" },
  { id: "a", lead: "top" },
  { id: "a1", lead: "a" },
  { id: "a2", lead: "a" },
  { id: "b", lead: "top" },
  { id: "b1", lead: "b" },
];

function layout({
  collapsed = [] as string[],
  room = 1000,
  compact = true,
  rows = data,
} = {}) {
  const nodes = foldTree(rows, {
    id: (row) => row.id,
    parent: (row) => row.lead,
    collapsed,
  });
  const org = layoutOrg(nodes, {
    cardWidth: 100,
    cardHeight: 50,
    room,
    compact,
  });
  return {
    ...org,
    at: Object.fromEntries(
      nodes.map(({ id }, i) => [id, [org.spots[i].x, org.spots[i].y]]),
    ),
  };
}

describe("layoutOrg", () => {
  it("stands reports who lead no one in a column", () => {
    const { at, width, height } = layout();
    expect(at).toEqual({
      top: [70, 0],
      a: [0, 90],
      a1: [16, 148],
      a2: [16, 206],
      b: [140, 90],
      b1: [156, 148],
    });
    expect([width, height]).toEqual([256, 256]);
  });

  it("stands them beside each other without `compact`", () => {
    const { at } = layout({ compact: false });
    expect(at).toEqual({
      top: [155, 0],
      a: [62, 90],
      a1: [0, 180],
      a2: [124, 180],
      b: [248, 90],
      b1: [248, 180],
    });
  });

  it("stands all in a column when the levels are too wide", () => {
    const { at, width } = layout({ room: 255 });
    expect(at).toEqual({
      top: [0, 0],
      a: [16, 58],
      a1: [32, 116],
      a2: [32, 174],
      b: [16, 232],
      b1: [32, 290],
    });
    expect(width).toBe(132);
  });

  it("keeps folded managers beside each other", () => {
    const { at } = layout({ collapsed: ["a", "b"] });
    expect(at).toEqual({ top: [62, 0], a: [0, 90], b: [124, 90] });
  });

  it("leaves no small step in a line that goes down", () => {
    const { at, links } = layout({
      compact: false,
      rows: [
        { id: "top" },
        { id: "a", lead: "top" },
        { id: "a1", lead: "a" },
        { id: "a2", lead: "a" },
        { id: "a3", lead: "a" },
        { id: "a31", lead: "a3" },
        { id: "a32", lead: "a3" },
      ],
    });
    expect(at.a[0]).toBe(at.top[0]);
    expect(links[0].d).toBe(`M${at.a[0] + 50.5},50V70.5H${at.a[0] + 50.5}V90`);
  });

  it("starts a second chart beside the first", () => {
    const { at } = layout({
      rows: [{ id: "x" }, { id: "y" }, { id: "y1", lead: "y" }],
    });
    expect(at).toEqual({ x: [0, 0], y: [124, 0], y1: [140, 58] });
  });
});
