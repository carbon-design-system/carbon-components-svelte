<script>
  import {
    Button,
    Content,
    DataTable,
    Tearsheet,
  } from "carbon-components-svelte";

  const cities = ["Sydney", "Dallas", "Tokyo"];
  const rows = Array.from({ length: 1240 }, (_, i) => ({
    id: i,
    name: `srv-${String(i).padStart(4, "0")}`,
    city: cities[i % 3],
    state: i % 7 ? "Running" : "Stopped",
  }));

  let open = true;
  let selectedRowIds = [];
</script>

<Content>
  <Button on:click={() => (open = true)}>Choose servers</Button>
</Content>

<Tearsheet
  bind:open
  flush
  titleText="Choose servers"
  descriptionText="They restart during the maintenance window."
>
  <DataTable
    batchSelection
    fill
    stickyHeader
    virtualize
    bind:selectedRowIds
    headers={[
      { key: "name", value: "Name" },
      { key: "city", value: "City" },
      { key: "state", value: "State" },
    ]}
    {rows}
  />
  <svelte:fragment slot="actions">
    <Button kind="secondary" on:click={() => (open = false)}>Cancel</Button>
    <Button on:click={() => (open = false)}>Add</Button>
  </svelte:fragment>
</Tearsheet>
