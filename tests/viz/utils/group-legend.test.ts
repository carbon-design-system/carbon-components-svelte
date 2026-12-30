import {
  branchAccessor,
  dropGroups,
  listGroups,
  nextHidden,
} from "../../../src/viz/utils/group-legend.js";

type Row = { id: string; parent: string | null };
const tree: Row[] = [
  { id: "layout", parent: "render" },
  { id: "main", parent: null },
  { id: "render", parent: "main" },
  { id: "fetch", parent: "main" },
];
const id = (row: Row) => row.id;
const parent = (row: Row) => row.parent;
const branches = (rows: Row[], root: string | null) => {
  const branchOf = branchAccessor(rows, id, parent, root);
  return rows.map((row, i) => branchOf(row, i));
};

describe("nextHidden", () => {
  const keys = ["a", "b", "c"];

  test("hides, shows, and keeps the last one", () => {
    expect(nextHidden(keys, [], "b", false)).toEqual(["b"]);
    expect(nextHidden(keys, ["b"], "b", false)).toEqual([]);
    expect(nextHidden(keys, ["a", "b"], "c", false)).toEqual(["a", "b"]);
  });

  test("isolates one, then brings the others back", () => {
    expect(nextHidden(keys, ["c"], "b", true)).toEqual(["a", "c"]);
    expect(nextHidden(keys, ["a", "c"], "b", true)).toEqual([]);
  });
});

describe("branchAccessor", () => {
  test("is the row under the only top, in any order of the rows", () => {
    expect(branches(tree, null)).toEqual(["render", "", "render", "fetch"]);
  });

  test("is the row under the root, and nothing outside of it", () => {
    expect(branches(tree, "render")).toEqual(["layout", "", "", ""]);
  });

  test("is each top when there are several", () => {
    const rows = [...tree, { id: "worker", parent: null }];
    expect(branches(rows, null)).toEqual([
      "main",
      "main",
      "main",
      "main",
      "worker",
    ]);
  });

  test("ends in a loop", () => {
    const rows = [
      { id: "a", parent: "b" },
      { id: "b", parent: "a" },
    ];
    expect(branches(rows, null)).toEqual(["", ""]);
  });
});

describe("dropGroups", () => {
  const branchOf = branchAccessor(tree, id, parent, null);

  test("drops a hidden branch with all that is below it", () => {
    const left = dropGroups(tree, branchOf, new Set(["render"]));
    expect(left.map(id)).toEqual(["main", "fetch"]);
  });

  test("drops what is below a hidden row of another group", () => {
    const left = dropGroups(tree, id, new Set(["render"]), { id, parent });
    expect(left.map(id)).toEqual(["main", "fetch"]);
  });
});

test("listGroups leaves out rows without a group", () => {
  expect(listGroups(["b", null, "a", "", "b"], (key) => key)).toEqual([
    "b",
    "a",
  ]);
});
