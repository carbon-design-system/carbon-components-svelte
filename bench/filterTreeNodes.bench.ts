// Pure-logic benchmark: no jsdom, no Svelte, run directly via bun (`bunx ostia bench bench/<this file>.bench.ts`, optionally filtered — see contributing/performance.md).
// filterTreeNodes filters a hierarchical tree by a predicate function, with options
// to include/exclude children and ancestors of matching nodes.
import { group, range, task } from "ostia";
import { filterTreeNodes } from "../src/utils/filter-tree-nodes.js";
import { buildBushyTree, type TreeNode } from "./fixtures/bushy-tree";

/**
 * Build a chain (single-path) tree: node 0 -> node 1 -> node 2 -> ... -> node N-1.
 * @param totalNodes Number of nodes in the chain
 */
function buildChainTree(totalNodes: number): TreeNode[] {
  if (totalNodes <= 0) return [];

  let current: TreeNode = { id: 0, text: "Node 0" };
  const root = current;

  for (let i = 1; i < totalNodes; i++) {
    const child: TreeNode = { id: i, text: `Node ${i}` };
    current.nodes = [child];
    current = child;
  }

  return [root];
}

// Predicates (deterministic, used across multiple cases)
const predicateMatchNone = (n: TreeNode) => n.text.includes("zzz");
const predicateMatchFew = (n: TreeNode) => n.id % 100 === 0;
const predicateMatchAll = (_n: TreeNode) => true;

// `{ gc: true }` on every group forces `Bun.gc(true)` between trials —
// mitata's per-bench `.gc("inner")` equivalent (see contributing/performance.md).
// filterTreeNodes does recursive cloning and filtering, which is
// allocation-heavy, so without it numbers inflate by 20-60x. See
// contributing/performance.md and dataTableSort.bench.ts for details.

const withFamily = { includeChildren: true, includeAncestors: true };

const CASES: Array<
  [
    name: string,
    build: (totalNodes: number) => TreeNode[],
    predicate: (node: TreeNode) => boolean,
    options?: typeof withFamily,
  ]
> = [
  ["bushy, match none", buildBushyTree, predicateMatchNone],
  ["bushy, match few", buildBushyTree, predicateMatchFew],
  ["bushy, match all", buildBushyTree, predicateMatchAll],
  [
    "bushy, match few, includeChildren",
    buildBushyTree,
    predicateMatchFew,
    withFamily,
  ],
  // A matching root with includeChildren clones the whole tree, so this one
  // match costs about as much as matching every node.
  [
    "bushy, match root only, includeChildren",
    buildBushyTree,
    (n) => n.id === 0,
    withFamily,
  ],
  ["chain, match few", buildChainTree, predicateMatchFew],
];

for (const [name, build, predicate, options] of CASES) {
  group(
    `filterTreeNodes ${name}`,
    () => {
      for (const size of range(100, 10_000)) {
        const tree = build(size);
        task(`${size} nodes`, () => filterTreeNodes(tree, predicate, options));
      }
    },
    { gc: true },
  );
}
