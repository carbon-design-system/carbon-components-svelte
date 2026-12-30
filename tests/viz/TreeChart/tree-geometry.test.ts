import { layoutTree } from "../../../src/viz/TreeChart/tree-geometry.js";
import { foldTree } from "../../../src/viz/utils/fold-tree.js";

type Row = { id: string; up?: string };
const data: Row[] = [
  { id: "pump" },
  { id: "drive", up: "pump" },
  { id: "motor", up: "drive" },
  { id: "winding", up: "motor" },
  { id: "rotor", up: "motor" },
  { id: "coupling", up: "drive" },
  { id: "wheel", up: "pump" },
];

function layout({
  collapsed = [] as string[],
  rows = data,
  ...options
}: {
  collapsed?: string[];
  rows?: Row[];
  room?: number;
  height?: number;
  isAligned?: boolean;
} = {}) {
  const nodes = foldTree(rows, {
    id: (row) => row.id,
    parent: (row) => row.up,
    collapsed,
  });
  const tree = layoutTree(nodes, {
    nameOf: (node) => node.id,
    widthOf: (text) => text.length * 10,
    room: 0,
    height: 0,
    isAligned: false,
    ...options,
  });
  return {
    ...tree,
    at: Object.fromEntries(nodes.map(({ id }, i) => [id, tree.spots[i]])),
  };
}

describe("layoutTree", () => {
  it("gives a name a line, and stands one above in the middle of its own", () => {
    const { at, height } = layout();
    expect(height).toBe(4 * 28);
    const { winding, rotor, motor, coupling, drive } = at;
    expect([winding.y, rotor.y, coupling.y]).toEqual([14.5, 42.5, 70.5]);
    expect(motor.y).toBe(28.5);
    expect(drive.y).toBe(49.5);
  });

  it("keeps the names of a level in one column, and no two columns touch", () => {
    for (const room of [0, 500, 5000]) {
      const { at, width } = layout({ room });
      expect(at.motor.x).toBe(at.coupling.x);
      expect(at.motor.dot).toBeGreaterThan(at.coupling.x + 50);
      expect(at.motor.x - at.drive.dot).toBeGreaterThanOrEqual(40);
      expect(width).toBe(at.winding.x + at.winding.width);
      if (room === 500) expect(width).toBeLessThanOrEqual(room);
    }
  });

  it("stands all that has nothing below it in the last column", () => {
    const { at } = layout({ isAligned: true });
    expect(at.wheel.x).toBe(at.winding.x);
    expect(at.coupling.x).toBe(at.winding.x);
    expect(at.motor.x).toBeLessThan(at.winding.x);
  });

  it("shares a height, but never so that names touch", () => {
    expect(layout({ height: 200 }).height).toBe(200);
    expect(layout({ height: 20 }).height).toBe(4 * 18);
  });

  it("has room for a count in the last column", () => {
    const { at, width } = layout({ collapsed: ["drive"] });
    expect(width).toBe(at.drive.dot + 8 + 10);
  });

  it("draws a line from the dot to the name", () => {
    const { at, links } = layout({ collapsed: ["drive"] });
    const { pump, wheel } = at;
    expect(links[1]).toEqual({
      id: "wheel",
      d: `M${pump.dot + 3.5},${pump.y}H${wheel.x - 19.5}V${wheel.y}H${wheel.x - 8}`,
    });
  });
});
