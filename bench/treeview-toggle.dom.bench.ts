import { fireEvent, render } from "@testing-library/svelte";
import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
import { task } from "ostia";
import { tick } from "svelte";
import { buildBushyTree } from "./fixtures/bushy-tree";

const nodes = buildBushyTree(1_000);

// No { gc: true } on a component bench: see contributing/performance.md.
for (const virtualize of [false, true]) {
  const { container } = render(TreeView, {
    props: { nodes, labelText: "Tree", virtualize },
  });

  // Each call alternates between collapse and expand.
  task(
    `toggle root expand/collapse, TreeView 1000 nodes (${virtualize ? "virtualized" : "not virtualized"})`,
    async () => {
      await fireEvent.click(
        container.querySelector(".bx--tree-parent-node__toggle"),
      );
      await tick();
    },
  );
}
