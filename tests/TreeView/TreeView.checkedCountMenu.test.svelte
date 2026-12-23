<script lang="ts">
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
</script>

<TreeView
  labelText="Resources"
  selectionMode="checkbox"
  showCheckedCount
  nodes={[
    {
      id: "accounts",
      text: "accounts",
      badge: "2h",
      nodes: [
        { id: "api", text: "api.yaml" },
        { id: "worker", text: "worker.yaml" },
      ],
    },
  ]}
  checkedIds={["api"]}
>
  <svelte:fragment slot="menu">
    <ContextMenuOption labelText="Copy" />
  </svelte:fragment>
</TreeView>
