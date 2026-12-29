// @vitest-environment node
import {
  countStatuses,
  findProblem,
  type StatusNode,
} from "../../src/utils/tree-status.js";

type Node = StatusNode & { nodes?: Node[] };

function maps(nodes: Node[]) {
  const nodeMap = new Map<string | number, Node>();
  const parentIdById = new Map<string | number, unknown>();
  const walk = (list: Node[], parent: unknown) => {
    for (const node of list) {
      nodeMap.set(node.id, node);
      parentIdById.set(node.id, parent);
      walk(node.nodes ?? [], node.id);
    }
  };
  walk(nodes, null);
  return { nodeMap, parentIdById };
}

const tree = maps([
  {
    id: "a",
    nodes: [
      { id: "a1", status: "caution-minor" },
      {
        id: "a2",
        status: "in-progress",
        nodes: [
          { id: "a2x", status: "failed", disabled: true },
          { id: "a2y", status: "failed" },
        ],
      },
      { id: "a3", status: "succeeded" },
    ],
  },
  { id: "b", holds: { "caution-minor": 3, normal: 9 } },
  { id: "c", status: "in-progress" },
]);

it("counts the statuses inside each branch that rise", () => {
  expect(
    Object.fromEntries(countStatuses(tree.nodeMap, tree.parentIdById)),
  ).toEqual({
    a: { failed: 2, "caution-minor": 1, "in-progress": 1 },
    a2: { failed: 2 },
    b: { "caution-minor": 3 },
  });
});

it("visits each problem once, both ways, and goes around", () => {
  for (const [step, expected] of [
    [1, ["a1", "a2y", "b", "a1"]],
    [-1, ["b", "a2y", "a1", "b"]],
  ] as const) {
    let from: string | number | undefined;
    const visited = expected.map(() => {
      from = findProblem({ ...tree, from, step });
      return from;
    });
    expect(visited).toEqual([...expected]);
  }
});

it("goes from a closed branch to the state that it shows", () => {
  expect(findProblem({ ...tree, from: "a", step: 1, inside: "failed" })).toBe(
    "a2y",
  );
  expect(findProblem({ ...tree, from: "a", step: 1 })).toBe("a1");
  // Its children aren't loaded: on to the next one.
  expect(
    findProblem({ ...tree, from: "b", step: 1, inside: "caution-minor" }),
  ).toBe("a1");
});

it("finds nothing in a tree without problems", () => {
  const calm = maps([{ id: 1, status: "in-progress" }, { id: 2 }]);
  expect(findProblem({ ...calm, from: 1, step: 1 })).toBeUndefined();
});

it("counts what a branch still has to load", () => {
  const { nodeMap, parentIdById } = maps([
    {
      id: "logs",
      holds: { failed: 3 },
      nodes: [{ id: "log-1", status: "failed" }],
    },
  ]);
  const inside = (total: number) =>
    countStatuses(nodeMap, parentIdById, new Map([["logs", { total }]])).get(
      "logs",
    );
  expect(inside(50)).toEqual({ failed: 3 });
  // All loaded: what the nodes say counts.
  expect(inside(1)).toEqual({ failed: 1 });
});
