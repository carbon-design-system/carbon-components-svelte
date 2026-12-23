<script>
  import { Button, TreeView } from "carbon-components-svelte";

  let treeView;
  let requests = 0;

  // Stands in for a server that is down for the first request.
  async function loadNodes() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    requests += 1;
    if (requests === 1) throw new Error("503 Service Unavailable");
    return {
      nodes: [
        { id: "payments-core", text: "payments-core" },
        { id: "accounts", text: "accounts" },
        { id: "reporting", text: "reporting" },
      ],
    };
  }
</script>

<TreeView
  bind:this={treeView}
  labelText="Resources"
  {loadNodes}
  emptyText="No resources yet"
/>

<Button
  kind="tertiary"
  size="small"
  style="margin-top: 1rem"
  on:click={() => treeView.reloadNode()}
>
  Refresh
</Button>
