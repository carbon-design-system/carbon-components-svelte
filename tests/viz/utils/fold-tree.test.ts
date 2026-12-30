import { foldTree } from "../../../src/viz/utils/fold-tree.js";

type Row = { id: string; up: string | null };
const rows = (text: string): Row[] =>
  text.split(" ").map((pair) => {
    const [id, up] = pair.split("<");
    return { id, up: up ?? null };
  });
const read = { id: (row: Row) => row.id, parent: (row: Row) => row.up };
const ids = (text: string, collapsed: string[] = []) =>
  foldTree(rows(text), { ...read, collapsed }).map(({ id }) => id);

describe("foldTree", () => {
  it("puts each node before what is under it, in the order of the rows", () => {
    expect(ids("b1<b a b<a c<a b2<b")).toEqual(["a", "b", "b1", "b2", "c"]);
  });

  it("leaves out what is folded, and keeps its count", () => {
    const nodes = foldTree(rows("a b<a b1<b b2<b c<a"), {
      ...read,
      collapsed: ["b", "c"],
    });
    expect(
      nodes.map(({ id, depth, count, isFolded }) => [
        id,
        depth,
        count,
        isFolded,
      ]),
    ).toEqual([
      ["a", 0, 2, false],
      ["b", 1, 2, true],
      ["c", 1, 0, false],
    ]);
  });

  it("starts at a row without a known parent", () => {
    expect(ids("b<gone a c<a")).toEqual(["b", "a", "c"]);
  });

  it("draws a cycle once, and a repeated id once", () => {
    expect(ids("a<b b<a c<c a")).toEqual(["b", "a", "c"]);
  });

  it("takes a chain of any depth", () => {
    const chain = Array.from({ length: 12_000 }, (_, i) => ({
      id: String(i),
      up: i > 0 ? String(i - 1) : null,
    }));
    const nodes = foldTree(chain, { ...read, collapsed: [] });
    expect(nodes[11_999].depth).toBe(11_999);
  });
});
