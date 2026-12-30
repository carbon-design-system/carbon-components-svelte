import {
  ALL,
  sequenceTree,
} from "../../../src/viz/SequenceSunburst/sequence-tree.js";

type Row = { way: string | string[] | null; n?: number | null };

const tree = (rows: Row[], hidden: string[] = []) =>
  sequenceTree(rows, {
    steps: (row) => row.way,
    value: (row) => row.n,
    separator: "/",
    hidden: new Set(hidden),
  }).map(({ id, parent, value, stopped }) => [id, parent, value, stopped]);

const ROWS: Row[] = [
  { way: "Home / Cart/Order", n: 4 },
  { way: ["Home", "Cart"], n: 3 },
  { way: "Search", n: 2 },
];

describe("sequenceTree", () => {
  test("adds up the ways that start the same, and counts who stopped", () => {
    expect(tree(ROWS)).toEqual([
      [ALL, null, 9, 0],
      ["Home", ALL, 7, 0],
      ["Home/Cart", "Home", 7, 3],
      ["Home/Cart/Order", "Home/Cart", 4, 4],
      ["Search", ALL, 2, 2],
    ]);
  });

  test("leaves out a whole way with a hidden step, and keeps its steps", () => {
    expect(tree(ROWS, ["Order"])).toEqual([
      [ALL, null, 5, 0],
      ["Home", ALL, 3, 0],
      ["Home/Cart", "Home", 3, 3],
      ["Home/Cart/Order", "Home/Cart", 0, 0],
      ["Search", ALL, 2, 2],
    ]);
  });

  test("skips a row without steps or without a count", () => {
    expect(
      tree([
        { way: "", n: 1 },
        { way: null, n: 1 },
        { way: "Home", n: null },
        { way: "Home", n: -1 },
      ]),
    ).toEqual([[ALL, null, 0, 0]]);
  });
});
