<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";

  export let onEvent: (name: string, detail: unknown) => void = () => {};
  /** Keeps the rows as they are until `save()`. */
  export let slow = false;
  export let rows = [
    { id: "a", step: "Open a bridge", owner: "Ana", phase: "Prepare" },
    { id: "b", step: "Stop the jobs", owner: "Mei", phase: "Fail over" },
    { id: "c", step: "Check the lag", owner: "Ana", phase: "Prepare" },
    { id: "d", step: "Drain traffic", owner: "Yusuf", phase: "Fail over" },
    { id: "e", step: "Take a backup", owner: "Ana", phase: "Prepare" },
  ];
  let saved = rows;
  export const save = () => {
    rows = saved;
  };
</script>

<DataTable
  reorderable
  sortable
  headers={[
    { key: "step", value: "Step" },
    { key: "owner", value: "Owner" },
  ]}
  {rows}
  {...$$restProps}
  on:row:move={({ detail }) => {
    onEvent("move", detail);
    saved = detail.rows;
    if (!slow) save();
  }}
  on:sort={({ detail }) => onEvent("sort", detail)}
  on:click:row={() => onEvent("click:row", undefined)}
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
    </ToolbarContent>
  </Toolbar>
</DataTable>
