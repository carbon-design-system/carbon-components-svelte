import { layoutLayered } from "carbon-components-svelte/viz/utils/layout-layered.js";

const SIZE = { nodeWidth: 160, nodeHeight: 48 };
type Options = Partial<Parameters<typeof layoutLayered>[2]>;

/** `"a-b b-c"`, with the nodes in the order they are named in. */
function lay(text: string, options: Options = {}, lanes = {}) {
  const links = text.split(" ").map((pair) => {
    const [source, target] = pair.split("-");
    return { source, target };
  });
  const ids = new Set(links.flatMap(({ source, target }) => [source, target]));
  const nodes = [...ids].map((id) => ({
    id,
    lane: (lanes as Record<string, string>)[id],
  }));
  return layoutLayered(nodes, links, { ...SIZE, ...options });
}
type Result = ReturnType<typeof lay>;
const ranks = ({ nodes }: Result) =>
  Object.fromEntries(nodes.map(({ id, rank }) => [id, rank]));
const node = ({ nodes }: Result, id: string) =>
  nodes.find((each) => each.id === id) ?? expect.unreachable(id);
const link = ({ links }: Result, text: string) =>
  links.find(({ source, target }) => `${source}-${target}` === text) ??
  expect.unreachable(text);

/** Links with a part that runs through a node. */
const behind = ({ nodes, links }: Result) =>
  links.flatMap(({ source, target, points }) =>
    points.slice(1).flatMap((to, i) => {
      const from = points[i];
      return nodes
        .filter(
          ({ x, y, width, height }) =>
            Math.max(from.x, to.x) > x &&
            Math.min(from.x, to.x) < x + width &&
            Math.max(from.y, to.y) > y &&
            Math.min(from.y, to.y) < y + height,
        )
        .map(({ id }) => `${source}-${target} is behind ${id}`);
    }),
  );

const ORDER =
  "shop-orders portal-orders portal-price shop-price orders-credit orders-plan orders-stock plan-line plan-stock line-ship stock-ship ship-invoice credit-ledger invoice-ledger";

describe("layoutLayered", () => {
  it("puts each node after all that lead to it", () => {
    expect(ranks(lay("a-b b-c a-c c-d"))).toEqual({ a: 0, b: 1, c: 2, d: 3 });
    expect(lay("a-b", {}).width).toBe(160 + 40 + 160);
    expect(lay("a-b", { isVertical: true })).toMatchObject({
      width: 160,
      height: 48 + 40 + 48,
    });
  });

  it("puts one that nothing leads to right before its first target", () => {
    expect(ranks(lay("a-b b-c c-d x-c x-d"))).toEqual({
      a: 0,
      b: 1,
      c: 2,
      d: 3,
      x: 1,
    });
  });

  it("runs a link that closes a circle back, beside the others", () => {
    const laid = lay("a-b b-a");
    expect(ranks(laid)).toEqual({ a: 0, b: 1 });
    expect(link(laid, "a-b")).toMatchObject({
      isBack: false,
      points: [
        { x: 160, y: 24 },
        { x: 200, y: 24 },
      ],
    });
    expect(link(laid, "b-a")).toMatchObject({
      isBack: true,
      points: [
        { x: 200, y: 36 },
        { x: 160, y: 36 },
      ],
    });
    // One that is part of no way in has a rank too.
    expect(ranks(lay("a-b b-c c-b"))).toEqual({ a: 0, b: 1, c: 2 });
    expect(link(lay("a-b b-b"), "b-b").isBack).toBe(true);
  });

  it.each([false, true])(
    "keeps lines off the nodes, vertical: %s",
    (isVertical) => {
      const lanes = { shop: "x", portal: "x", orders: "y", credit: "z" };
      expect(behind(lay(ORDER, { isVertical }))).toEqual([]);
      expect(behind(lay(ORDER, { isVertical }, lanes))).toEqual([]);
      expect(behind(lay(`${ORDER} ledger-shop`, { isVertical }))).toEqual([]);
    },
  );

  it("keeps the nodes of a rank apart", () => {
    const { nodes } = lay(ORDER);
    for (const a of nodes)
      for (const b of nodes)
        if (a.id !== b.id && a.rank === b.rank)
          expect(Math.abs(a.y - b.y)).toBeGreaterThanOrEqual(48 + 16);
  });

  it("orders a rank so that lines don't cross", () => {
    const laid = lay("a-d b-c a-e b-f");
    expect(laid.nodes.map(({ id }) => id).join("")).toMatch(
      /^(ab(de|ed)(cf|fc)|ba(cf|fc)(de|ed))$/,
    );
  });

  it("gives lines that don't belong together a turn of their own", () => {
    const { links } = lay("a-c b-c b-d a-e e-d");
    const turnOf = (from: string) =>
      new Set(
        links
          .filter(({ source }) => source === from)
          .map(({ points }) => points[1].x),
      );
    expect([...turnOf("a")]).toHaveLength(1);
    expect([...turnOf("b")]).toHaveLength(1);
    expect(turnOf("a")).not.toEqual(turnOf("b"));
    // Two nodes with the same targets share it.
    const shared = lay("a-c a-d b-c b-d").links.flatMap(({ points }) =>
      points.slice(1, -1).map(({ x }) => x),
    );
    expect(new Set(shared).size).toBe(1);
  });

  it("folds what only a node leads to", () => {
    const open = lay(ORDER);
    expect(node(open, "plan")).toMatchObject({ under: 1, hidden: 0 });
    expect(node(open, "credit").under).toBe(0);

    const folded = lay(ORDER, { collapsed: ["plan"] });
    expect(node(folded, "plan")).toMatchObject({ isFolded: true, hidden: 1 });
    expect(folded.nodes.map(({ id }) => id)).not.toContain("line");
    // Another way leads there.
    expect(node(folded, "stock").rank).toBe(3);
    expect(folded.links.some(({ source }) => source === "line")).toBe(false);
  });

  it("has a band for each lane, in their order", () => {
    const lanes = { a: "One", b: "Two", c: "One" };
    const laid = lay("a-b b-c", {}, lanes);
    expect(laid.lanes.map(({ key }) => key)).toEqual(["One", "Two"]);
    const [one, two] = laid.lanes;
    expect(two.y).toBeGreaterThan(one.y + one.height);
    expect(node(laid, "a").y).toBe(one.y);
    expect(node(laid, "c").y).toBe(one.y);
    expect(node(laid, "b").y).toBe(two.y);

    const turned = lay("a-b b-c", { lanes: ["Two", "One"] }, lanes);
    expect(turned.lanes.map(({ key }) => key)).toEqual(["Two", "One"]);
  });

  it("lays out nothing, and nodes without links", () => {
    expect(layoutLayered([], [], SIZE)).toMatchObject({
      nodes: [],
      width: 0,
      height: 0,
    });
    expect(
      layoutLayered([{ id: "a" }, { id: "b" }], [], SIZE).nodes,
    ).toMatchObject([
      { id: "a", rank: 0, y: 0 },
      { id: "b", rank: 0, y: 72 },
    ]);
  });
});
