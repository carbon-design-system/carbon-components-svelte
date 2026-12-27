<script lang="ts">
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";

  export let virtualize = false;
  export let menu = false;

  const nodes = [
    {
      id: "AI and analytics",
      text: "AI and analytics",
      badge: "2h",
      nodes: [
        { id: "Db2 on cloud", text: "Db2" },
        { id: "watsonx", text: "watsonx" },
      ],
    },
  ];
  const props = {
    labelText: "Services",
    selectionMode: "checkbox" as const,
    showCheckedCount: true,
    expandedIds: ["AI and analytics"],
    checkedIds: ["Db2 on cloud"],
    nodes,
  };
</script>

{#if menu}
  <TreeView {...props} {virtualize}>
    <svelte:fragment slot="menu">
      <ContextMenuOption labelText="Copy" />
    </svelte:fragment>
  </TreeView>
{:else}
  <TreeView {...props} {virtualize} />
{/if}
