import {
  describeNode,
  endRows,
  GRAPH_WORDS,
  joinGraph,
  linkWidths,
} from "../../../src/viz/utils/graph.js";

const read = {
  id: (row: { id: string }) => row.id,
  source: (row: { a: string }) => row.a,
  target: (row: { b: string }) => row.b,
  value: (row: { n?: number }) => row.n,
  directed: true,
};
const nodes = [{ id: "a" }, { id: "b" }, { id: "a" }];
const pairs = [
  { a: "a", b: "b", n: 1 },
  { a: "b", b: "a", n: 2 },
  { a: "a", b: "b", n: 4 },
  { a: "b", b: "b", n: 1 },
  { a: "a", b: "gone", n: 9 },
];
const list = (directed: boolean) =>
  joinGraph(nodes, pairs, { ...read, directed }).links.map(
    ({ source, target, value }) => [source.id, target.id, value],
  );

test("joinGraph sums a pair, both ways without a direction", () => {
  expect(list(true)).toEqual([
    ["a", "b", 5],
    ["b", "a", 2],
    ["b", "b", 1],
  ]);
  expect(list(false)).toEqual([
    ["a", "b", 7],
    ["b", "b", 1],
  ]);
  const plain = joinGraph(nodes, pairs, { ...read, value: undefined });
  expect(plain.links.map(({ value }) => value)).toEqual([1, 1, 1]);
  const graph = joinGraph(nodes, pairs, read);
  expect(graph.nodes.map(({ links }) => links.length)).toEqual([2, 3]);
});

test("linkWidths draws links of one value thin", () => {
  expect(linkWidths([{ value: 3 }, { value: 3 }], [1, 5])).toEqual([1, 1]);
  expect(linkWidths([{ value: 3 }, { value: 5 }], [1, 5])).toEqual([1, 5]);
});

test("a node with many links names the largest, and counts the others", () => {
  const { nodes: many } = joinGraph(
    Array.from({ length: 12 }, (_, i) => ({ id: `n${i}` })),
    Array.from({ length: 11 }, (_, i) => ({
      a: "n0",
      b: `n${i + 1}`,
      n: i + 1,
    })),
    read,
  );
  const options = { write: String, words: GRAPH_WORDS };
  const rows = endRows(many[0], {
    ...options,
    directed: true,
    colorOf: () => "red",
  });
  expect(rows).toHaveLength(9);
  expect(rows[0]).toEqual({ label: "→ n11", value: "11", color: "red" });
  expect(rows[8]).toEqual({ label: "3 more", value: "" });
  expect(
    describeNode(many[0], { ...options, directed: true, isSelected: false }),
  ).toBe(
    "n0, 11 links. To n11 11, n10 10, n9 9, n8 8, n7 7, n6 6, n5 5, n4 4, 3 more",
  );
});

test("endRows tells two nodes of one name apart", () => {
  const { nodes: twins } = joinGraph(
    [{ id: "a" }, { id: "b" }, { id: "c" }],
    [
      { a: "a", b: "b", n: 1 },
      { a: "a", b: "c", n: 1 },
    ],
    { ...read, label: () => "Pump" },
  );
  const labels = [true, false].map((directed) =>
    endRows(twins[0], {
      directed,
      write: String,
      words: GRAPH_WORDS,
      colorOf: () => "red",
    }).map(({ label }) => label),
  );
  for (const own of labels) expect(new Set(own).size).toBe(2);
});
