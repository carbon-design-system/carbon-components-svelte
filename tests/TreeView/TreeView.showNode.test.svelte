<svelte:options accessors />

<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";
  import { levelNodes } from "./fixtures";

  let treeview: TreeView;
  export let activeId: TreeNode["id"] | undefined = undefined;
  export let selectedIds: TreeNode["id"][] = [];
  export let expandedIds: TreeNode["id"][] = [];
  const nodes: ComponentProps<TreeView>["nodes"] = levelNodes();

  export const showNode: TreeView["showNode"] = (id, options) =>
    treeview.showNode(id, options);
</script>

<TreeView
  bind:this={treeview}
  labelText="showNode Test"
  {nodes}
  bind:activeId
  bind:selectedIds
  bind:expandedIds
  let:node
>
  {node.text}
</TreeView>
