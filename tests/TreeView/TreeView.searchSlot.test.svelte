<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";

  export let searchText = "";
</script>

<TreeView
  labelText="Resources"
  nodes={[
    { id: 1, text: "gateway", nodes: [{ id: 2, text: "my-gateway" }] },
    { id: 3, text: "ledger" },
  ]}
  {searchText}
  let:node
  let:match
>
  <span data-testid={node.id}>{match ? JSON.stringify(match) : "idle"}</span>
</TreeView>
