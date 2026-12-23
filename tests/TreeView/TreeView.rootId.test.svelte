<svelte:options accessors />

<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView>;

  export let rootId: Props["rootId"] = null;
  export let expandedIds: Props["expandedIds"] = [];
  export let selectedIds: Props["selectedIds"] = [];
  export let checkedIds: Props["checkedIds"] = [];
  export let selectionMode: Props["selectionMode"] = "highlight";
  export let virtualize: Props["virtualize"] = undefined;

  let treeView: TreeView;

  export const showNode = (id: string) => treeView.showNode(id);

  const nodes = [
    {
      id: "prod",
      text: "Production",
      nodes: [
        {
          id: "workers",
          text: "Workers",
          nodes: [
            { id: "worker-1", text: "worker-1" },
            { id: "worker-2", text: "worker-2" },
          ],
        },
        { id: "gateway", text: "gateway" },
      ],
    },
    { id: "staging", text: "Staging" },
  ];
</script>

<TreeView
  bind:this={treeView}
  labelText="Clusters"
  {nodes}
  {virtualize}
  {selectionMode}
  bind:rootId
  bind:expandedIds
  bind:selectedIds
  bind:checkedIds
/>
