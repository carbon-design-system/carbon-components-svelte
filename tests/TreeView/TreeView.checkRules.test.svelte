<svelte:options accessors />

<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView>;

  export let nodes: Props["nodes"] = [];
  export let expandedIds: Props["expandedIds"] = [];
  export let checkedIds: Props["checkedIds"] = [];
  export let checkRules: Props["checkRules"] = undefined;
  export let checkedCount: Props["checkedCount"] = undefined;
  export let showCheckedCount = true;
  export let checkedOnly = false;
  export let virtualize: Props["virtualize"] = undefined;
  export let loadChildren: Props["loadChildren"] = undefined;
  export let translateWithId: Props["translateWithId"] = undefined;
  export let rootId: Props["rootId"] = null;
  export let onAdd: (text: string) => void = () => {};

  let treeView: TreeView;
  export const addNode = (id: string | null) => treeView.addNode(id);
</script>

<TreeView
  bind:this={treeView}
  labelText="Resources"
  selectionMode="checkbox"
  pageSize={2}
  {nodes}
  {showCheckedCount}
  {checkedOnly}
  {virtualize}
  {loadChildren}
  {translateWithId}
  {rootId}
  bind:expandedIds
  bind:checkedIds
  bind:checkRules
  bind:checkedCount
  on:add={({ detail }) => onAdd(detail.node.text)}
/>
