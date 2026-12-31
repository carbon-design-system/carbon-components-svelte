<svelte:options accessors />

<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  export let totalRoots = 500;
  export let childrenPerRoot = 3;

  // Large enough that windowing matters: totalRoots visible rows when collapsed.
  function buildTree(
    roots: number,
    perRoot: number,
    disabled: TreeNode["id"][],
  ): TreeNode[] {
    const out: TreeNode[] = [];
    let next = 0;
    for (let r = 0; r < roots; r++) {
      const rootId = next++;
      const children: TreeNode[] = [];
      for (let c = 0; c < perRoot; c++) {
        const id = next++;
        children.push({
          id,
          text: `root-${rootId}-child-${c}`,
          disabled: disabled.includes(id),
        });
      }
      out.push({
        id: rootId,
        text: `root-${rootId}`,
        disabled: disabled.includes(rootId),
        nodes: children,
      });
    }
    return out;
  }

  export let disabledIds: TreeNode["id"][] = [];
  export let virtualize: ComponentProps<TreeView>["virtualize"] = {
    maxVisibleRows: 10,
  };
  export let multiselect = false;

  let treeview: TreeView;
  export let activeId: TreeNode["id"] = "";
  export let selectedIds: TreeNode["id"][] = [];
  let expandedIds: TreeNode["id"][] = [];
  $: nodes = buildTree(totalRoots, childrenPerRoot, disabledIds);

  export const showNode: TreeView<TreeNode>["showNode"] = (id, options) =>
    treeview.showNode(id, options);

  /** Shows the node while the rows are still those of the collapsed tree. */
  export function expandAndShowNode(
    branchId: TreeNode["id"],
    id: TreeNode["id"],
  ) {
    expandedIds = [branchId];
    treeview.showNode(id);
  }
</script>

<TreeView
  bind:this={treeview}
  labelText="Virtualized tree"
  {virtualize}
  {multiselect}
  {nodes}
  bind:activeId
  bind:selectedIds
  bind:expandedIds
  let:node
>
  {node.text}
</TreeView>
