<svelte:options accessors />

<script lang="ts">
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView>;

  export let nodes: NonNullable<Props["nodes"]> = [
    {
      id: "logs",
      text: "Logs",
      hasChildren: true,
      emptyText: "No logs yet",
    },
    { id: "metrics", text: "Metrics" },
  ];
  export let loadChildren: Props["loadChildren"] = undefined;
  export let loadNodes: Props["loadNodes"] = undefined;
  export let pageSize = 2;
  export let emptyText: Props["emptyText"] = undefined;
  export let expandedIds: Props["expandedIds"] = [];
  export let virtualize: Props["virtualize"] = undefined;
  export let translateWithId: Props["translateWithId"] = undefined;
  export let rootId: Props["rootId"] = null;

  let treeView: TreeView;

  export const reloadNode = (id?: string) => treeView.reloadNode(id);
  export const addNode = (id: string) => treeView.addNode(id);
</script>

<TreeView
  bind:this={treeView}
  labelText="Resources"
  {nodes}
  {loadChildren}
  {loadNodes}
  {pageSize}
  {emptyText}
  {virtualize}
  {translateWithId}
  {rootId}
  bind:expandedIds
>
  <svelte:fragment slot="menu" let:node>
    <ContextMenuOption labelText="Copy {node.text}" />
  </svelte:fragment>
</TreeView>
