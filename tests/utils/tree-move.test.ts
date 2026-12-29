// @vitest-environment node
import type { TreePlaces } from "carbon-components-svelte/utils/tree-move.js";
import {
  applyTreeMove,
  dropOnRow,
  indexByName,
} from "carbon-components-svelte/utils/tree-move.js";

type Node = { id: string; text: string; nodes?: Node[] };

const leaf = (id: string): Node => ({ id, text: id });
const branch = (id: string, ...nodes: Node[]): Node => ({
  id,
  text: id,
  nodes,
});

/** `a(b c) d` for a branch with two nodes next to a leaf. */
const outline = (nodes: ReadonlyArray<Node>): string =>
  nodes
    .map((node) => node.id + (node.nodes ? `(${outline(node.nodes)})` : ""))
    .join(" ");

const tree = [
  branch("a", leaf("a1"), branch("a2", leaf("x"), leaf("y"))),
  branch("b"),
  leaf("c"),
];

describe("applyTreeMove", () => {
  it.each([
    ["into a branch", "c", "b", 0, "a(a1 a2(x y)) b(c)"],
    ["to the end by default", "c", "a", undefined, "a(a1 a2(x y) c) b()"],
    ["down among its siblings", "a", null, 1, "b() a(a1 a2(x y)) c"],
    ["up among its siblings", "y", "a2", 0, "a(a1 a2(y x)) b() c"],
    ["with everything inside it", "a2", null, 0, "a2(x y) a(a1) b() c"],
    ["into a leaf", "a1", "c", 0, "a(a2(x y)) b() c(a1)"],
  ])("moves a node %s", (_, id, parentId, index, expected) => {
    expect(outline(applyTreeMove(tree, { id, parentId, index }))).toBe(
      expected,
    );
  });

  it.each([
    ["into itself", "a", "a"],
    ["into a branch inside it", "a", "a2"],
    ["that isn't there", "z", "b"],
    ["into a branch that isn't there", "c", "z"],
  ])("returns the same nodes for a node %s", (_, id, parentId) => {
    expect(applyTreeMove(tree, { id, parentId, index: 0 })).toBe(tree);
  });

  it("keeps the branches that don't change", () => {
    const next = applyTreeMove(tree, { id: "c", parentId: "b", index: 0 });
    expect(next[0]).toBe(tree[0]);
  });

  it("puts a node back with the place it left", () => {
    const moved = applyTreeMove(tree, { id: "a1", parentId: "a2", index: 1 });
    expect(outline(moved)).toBe("a(a2(x a1 y)) b() c");
    const back = applyTreeMove(moved, { id: "a1", parentId: "a", index: 0 });
    expect(back).toEqual(tree);
  });
});

describe("indexByName", () => {
  it.each([
    ["numbers by their value", [leaf("v2"), leaf("v10")], leaf("v9"), 1],
    ["last", [leaf("a"), leaf("b")], leaf("c"), 2],
    [
      "a leaf below branches that come first",
      [branch("x"), branch("z"), leaf("b"), leaf("d")],
      leaf("c"),
      3,
    ],
    [
      "a branch above the leaves",
      [branch("x"), branch("z"), leaf("b")],
      branch("y"),
      1,
    ],
    [
      "a branch among leaves, when they aren't apart",
      [branch("a"), leaf("b"), branch("d")],
      branch("c"),
      2,
    ],
  ])("puts %s", (_, siblings, node, expected) => {
    expect(indexByName(siblings, node)).toBe(expected);
  });
});

describe("dropOnRow", () => {
  const parents: Record<string, string | null> = {
    a: null,
    a1: "a",
    a2: "a",
    x: "a2",
    y: "a2",
    b: null,
    c: null,
  };
  const places: TreePlaces = {
    parentIdOf: (id) => parents[id],
    childIdsOf: (id) => Object.keys(parents).filter((k) => parents[k] === id),
  };
  const rows = {
    a: { id: "a", branch: true, open: true, depth: 0 },
    b: { id: "b", branch: true, open: false, depth: 0 },
    x: { id: "x", branch: false, open: false, depth: 2 },
    y: { id: "y", branch: false, open: false, depth: 2 },
  };

  it.each([
    ["a branch", rows.a, "a"],
    ["a leaf's branch", rows.x, "a2"],
  ])("without an order, names %s", (_, row, parentId) => {
    for (const at of [0.05, 0.5, 0.95]) {
      expect(dropOnRow(row, places, { at, depth: 0 }, false)).toEqual({
        parentId,
        index: null,
        line: null,
      });
    }
  });

  it.each([
    ["above a leaf", rows.y, 0.4, 2, "a2", 1, { after: false, depth: 2 }],
    ["below a leaf", rows.x, 0.6, 2, "a2", 1, { after: true, depth: 2 }],
    ["above a branch", rows.b, 0.2, 0, null, 1, { after: false, depth: 0 }],
    ["into a branch", rows.b, 0.5, 0, "b", 0, null],
    [
      "below a closed branch",
      rows.b,
      0.8,
      0,
      null,
      2,
      { after: true, depth: 0 },
    ],
    [
      "first in an open branch",
      rows.a,
      0.8,
      0,
      "a",
      0,
      { after: true, depth: 1 },
    ],
    ["after the parent", rows.y, 0.9, 1, "a", 2, { after: true, depth: 1 }],
    [
      "after the top branch",
      rows.y,
      0.9,
      -1,
      null,
      1,
      { after: true, depth: 0 },
    ],
    ["not past a sibling", rows.x, 0.9, 0, "a2", 1, { after: true, depth: 2 }],
  ])("with an order, goes %s", (_, row, at, depth, parentId, index, line) => {
    expect(dropOnRow(row, places, { at, depth }, true)).toEqual({
      parentId,
      index,
      line,
    });
  });
});
