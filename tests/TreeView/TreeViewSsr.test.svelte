<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";

  export let firstDisabled = false;
  export let activeId: string | undefined = undefined;
  export let selectedIds: string[] = [];
</script>

<TreeView
  labelText="Files"
  {activeId}
  {selectedIds}
  nodes={[
    { id: "a", text: "Reports", disabled: firstDisabled },
    { id: "b", text: "Invoices", nodes: [{ id: "b1", text: "2026" }] },
    { id: "c", text: "Archive" },
  ]}
/>
