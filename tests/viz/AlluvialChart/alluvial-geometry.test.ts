import {
  BAR,
  GAP,
  layoutFlow,
  nameRoom,
} from "../../../src/viz/AlluvialChart/alluvial-geometry.js";

const links = [
  { source: "Organic", target: "Signup", value: 60 },
  { source: "Paid", target: "Signup", value: 40 },
  { source: "Signup", target: "Activated", value: 70 },
  { source: "Signup", target: "Churned", value: 30 },
  { source: "Activated", target: "Paying", value: 45 },
];
const size = { width: 600, height: 300 };
const byName = (flow: ReturnType<typeof layoutFlow>) =>
  Object.fromEntries(flow.nodes.map((node) => [node.name, node]));

describe("layoutFlow", () => {
  test("puts names in columns by the longest way, and all ends at the end", () => {
    const flow = layoutFlow(links, size);
    expect(flow.columns).toBe(4);
    expect(flow.nodes.map(({ name, column }) => [name, column])).toEqual([
      ["Organic", 0],
      ["Paid", 0],
      ["Signup", 1],
      ["Activated", 2],
      ["Paying", 3],
      ["Churned", 3],
    ]);
  });

  test("draws all names on one scale, inside the height and apart", () => {
    const { nodes, height } = layoutFlow(links, size);
    const units = nodes.map((node) => node.height / node.value);
    expect(Math.max(...units) - Math.min(...units)).toBeCloseTo(0);
    for (const node of nodes) {
      expect(node.y).toBeGreaterThanOrEqual(-1e-6);
      expect(node.y + node.height).toBeLessThanOrEqual(height + 1e-6);
    }
    const [organic, paid] = nodes;
    expect(paid.y - organic.y - organic.height).toBeGreaterThanOrEqual(
      GAP - 1e-6,
    );
  });

  test("leaves out what leads back or to itself", () => {
    const flow = layoutFlow(
      [
        ...links,
        { source: "Paying", target: "Organic", value: 5 },
        { source: "Signup", target: "Signup", value: 5 },
      ],
      size,
    );
    expect(flow.links.map(({ index }) => index)).toEqual([0, 1, 2, 3, 4]);
    expect(byName(flow).Signup.value).toBe(100);
  });

  test("keeps a place for a flow in a column it skips, off the bars", () => {
    const flow = layoutFlow(
      [
        { source: "Web shop", target: "Order", value: 40 },
        { source: "Order", target: "Paid", value: 30 },
        { source: "Order", target: "Canceled", value: 6 },
        { source: "Web shop", target: "Canceled", value: 12 },
        { source: "Paid", target: "Shipped", value: 28 },
      ],
      { width: 405, height: 280 },
    );
    const { Order, Paid, ...others } = byName(flow);
    expect(Object.keys(others)).toEqual(["Web shop", "Shipped", "Canceled"]);
    // 40 and 12 share a column with one gap.
    expect(Order.height).toBeCloseTo(((280 - GAP) * 40) / 52);
    const skips = flow.links[3];
    const ends = skips.path
      .split(/[MCLZ]/)
      .filter(Boolean)
      .map((part) => (part.split(",").slice(-2) ?? []).map(Number));
    for (const bar of [Order, Paid]) {
      const beside = ends.filter(([x]) => Math.abs(x - bar.x) < 0.1);
      expect(beside).toHaveLength(2);
      const [top, bottom] = beside.map(([, y]) => y);
      expect(bottom - top).toBeCloseTo(skips.width, 0);
      const gap = Math.max(top - bar.y - bar.height, bar.y - bottom);
      expect(gap).toBeGreaterThanOrEqual(GAP - 0.2);
    }
  });

  test("gets higher when a column has many names", () => {
    const many = Array.from({ length: 40 }, (_, i) => ({
      source: `Name ${i}`,
      target: "All",
      value: 1,
    }));
    const { nodes, height } = layoutFlow(many, size);
    expect(height).toBeGreaterThan(40 * GAP);
    expect(nodes[0].height).toBeGreaterThan(0);
  });

  test("has nothing to draw without links", () => {
    expect(layoutFlow([], size)).toMatchObject({ nodes: [], links: [] });
  });
});

describe("nameRoom", () => {
  const widthOf = { name: (name: string) => name.length * 7, value: () => 25 };
  const at = (width: number) => {
    const flow = layoutFlow(links, { width, height: 300 });
    return { flow, ...nameRoom(flow, width, widthOf) };
  };

  test("drops the amounts before it cuts a name", () => {
    expect(at(700).hasValues).toBe(true);
    const { flow, hasValues, room } = at(460);
    expect(hasValues).toBe(false);
    for (const node of flow.nodes)
      expect(room(node)).toBeGreaterThanOrEqual(widthOf.name(node.name));
  });

  test("never lets the names of the last two columns touch", () => {
    const { flow, room } = at(260);
    const { Activated, Paying } = byName(flow);
    expect(room(Activated) + room(Paying)).toBeLessThan(
      Paying.x - Activated.x - BAR,
    );
  });

  test("keeps a name in one line off the one in two that faces it", () => {
    const width = 405;
    const flow = layoutFlow(
      [
        { source: "Shop", target: "Motor does not start", value: 21 },
        { source: "Shop", target: "Seal ring damaged on arrival", value: 41 },
        { source: "Motor does not start", target: "Repaired here", value: 21 },
        {
          source: "Seal ring damaged on arrival",
          target: "Replaced at no charge",
          value: 41,
        },
      ],
      { width, height: 300 },
    );
    const { room } = nameRoom(flow, width, widthOf);
    const { "Repaired here": last, "Motor does not start": before } =
      byName(flow);
    expect(room(before) + room(last) + 8).toBeLessThanOrEqual(
      last.x - before.x - BAR - 2 * 8,
    );
  });
});
