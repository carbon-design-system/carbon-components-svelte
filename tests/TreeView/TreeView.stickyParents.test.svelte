<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";

  export let searchText = "";
</script>

<TreeView
  labelText="Resources"
  selectionMode="checkbox"
  showCheckedCount
  stickyParents
  virtualize={{ containerHeight: 320 }}
  nodes={[
    {
      id: "accounts",
      text: "accounts",
      status: "caution-minor",
      nodes: Array.from({ length: 40 }, (_, i) => ({
        id: `file-${i}`,
        text: `file-${i}.yaml`,
      })),
    },
  ]}
  expandedIds={["accounts"]}
  checkedIds={["file-1", "file-2"]}
  {searchText}
/>
