import { render } from "@testing-library/svelte";
import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
import { task } from "ostia";
import { tick } from "svelte";
import { filterTreeNodes } from "../src/utils/filter-tree-nodes.js";
import { buildBushyTree, type TreeNode } from "./fixtures/bushy-tree";

// Module-level fixtures: build trees once, reuse across iterations
const tree10k = buildBushyTree(10_000);
const tree1k = buildBushyTree(1_000);
const checkedIds50 = Array.from({ length: 50 }, (_, i) => i * 200);

// No forced GC on DOM benches: forcing GC after every iteration over a
// large jsdom DOM object graph can induce thermal throttling that
// invalidates all numbers (including unrelated cases in the same run). See
// contributing/performance.md for details.
//
// All three instances persist for the whole file's run — each case only
// calls `result.rerender(...)` on its own component instance, so there's no
// query-ambiguity concern the way there would be with a DOM query spanning
// multiple instances (see dropdown-highlight.dom.bench.ts).

const registerFilterCase = (
  title: string,
  tree: TreeNode[],
  props: Record<string, unknown>,
): void => {
  // Filtered up front, so the task times only the component's update.
  const filteredA = filterTreeNodes(tree, (node) => node.text.includes("1"));
  const filteredB = filterTreeNodes(tree, (node) => node.text.includes("2"));

  const result = render(TreeView, {
    props: { nodes: filteredA, labelText: "Tree", ...props },
  });

  // Alternate, so the prop changes on every call.
  let n = 0;
  task(title, async () => {
    const nodes = n++ % 2 === 0 ? filteredA : filteredB;
    result.rerender({ nodes, labelText: "Tree", ...props });
    await tick();
  });
};

registerFilterCase(
  "filter keystroke, TreeView 10000 nodes (virtualized)",
  tree10k,
  { virtualize: true },
);
registerFilterCase(
  "filter keystroke, TreeView 1000 nodes (not virtualized)",
  tree1k,
  {},
);
// Checkbox mode runs resolveCheckboxState on every nodes change; compare with
// the plain virtualized case.
registerFilterCase(
  "filter keystroke, TreeView 10000 nodes (virtualized, checkbox mode)",
  tree10k,
  {
    virtualize: true,
    selectionMode: "checkbox",
    checkedIds: checkedIds50,
  },
);
