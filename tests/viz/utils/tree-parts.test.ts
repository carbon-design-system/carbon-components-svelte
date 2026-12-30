import { largestPart, treeParts } from "../../../src/viz/utils/tree-parts.js";

type Row = { id: string; parent: string | null; kb?: number; kind?: string };

const read = (
  rows: Row[],
  options: Partial<Parameters<typeof treeParts<Row>>[1]> = {},
) =>
  treeParts(rows, {
    id: "id",
    parent: "parent",
    value: "kb",
    root: null,
    hidden: new Set(),
    palette: "distinct",
    pinned: {},
    ...options,
  });

const TWO_TOPS: Row[] = [
  { id: "app", parent: null },
  { id: "main", parent: "app", kb: 30 },
  { id: "docs", parent: null },
  { id: "site", parent: "docs", kb: 10 },
];

describe("treeParts", () => {
  test("names the tops of a tree with several", () => {
    const { nodes, isAlone, hasTop } = read(TWO_TOPS);

    expect(nodes.map(({ path }) => path)).toEqual([[], ["app"], [], ["docs"]]);
    expect([isAlone, hasTop]).toEqual([false, false]);
  });

  test("one of two tops isn't the only one when the other is hidden", () => {
    const { nodes, isAlone, groups } = read(TWO_TOPS, {
      hidden: new Set(["app"]),
    });

    expect(nodes.map(({ item }) => item.id)).toEqual(["docs", "site"]);
    expect(isAlone).toBe(false);
    expect(groups.map(({ key, amount }) => [key, amount])).toEqual([
      ["app", undefined],
      ["docs", 10],
    ]);
  });

  test("lists a group that is drawn when none is hidden", () => {
    const rows = [
      { id: "a", parent: null, kind: "x" },
      { id: "b", parent: "a", kind: "y", kb: 5 },
      { id: "c", parent: "b", kind: "z", kb: 5 },
      { id: "d", parent: "a", kind: "none", kb: 0 },
    ];
    const keys = (options: Parameters<typeof read>[1]) =>
      read(rows, { group: "kind", ...options }).keys;

    expect(keys({})).toEqual(["x", "y", "z"]);
    expect(keys({ maxDepth: 1 })).toEqual(["x", "y"]);
    expect(keys({ hidden: new Set(["x"]) })).toEqual(["x", "y", "z"]);
    expect(keys({ root: "b" })).toEqual(["y", "z"]);
  });

  test("counts a group once where it is inside of itself", () => {
    const { groups } = read(
      [
        { id: "a", parent: null, kind: "x" },
        { id: "b", parent: "a", kind: "y" },
        { id: "c", parent: "b", kind: "x", kb: 5 },
        { id: "d", parent: "a", kind: "y", kb: 3 },
      ],
      { group: "kind" },
    );

    expect(groups.map(({ key, amount }) => [key, amount])).toEqual([
      ["x", 8],
      ["y", 8],
    ]);
  });
});

test("largestPart is a child of the only top, or a top", () => {
  expect(largestPart(read(TWO_TOPS))?.id).toBe("app");
  expect(largestPart(read(TWO_TOPS, { root: "docs" }))?.id).toBe("site");
});
