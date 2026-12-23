<script lang="ts">
  import { TreeView } from "carbon-components-svelte";

  let activeId = "";
  let selectedIds: string[] = [];
  let expandedIds: string[] = [];

  const nodes = [
    {
      id: "1",
      text: "Parent 1",
      badge: 12,
      nodes: [{ id: "1-1", text: "Child 1-1" }],
    },
    {
      id: "2",
      text: "Parent 2",
      badge: 12,
      nodes: [{ id: "2-1", text: "Child 2-1" }],
    },
  ];
</script>

<TreeView
  data-testid="tree-view"
  labelText="Tree"
  {nodes}
  bind:activeId
  bind:selectedIds
  bind:expandedIds
/>
