<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";
  import type { ComponentProps } from "svelte";

  export let filters: ComponentProps<DataTable>["filters"] = [];
  export let filterMode: "remove" | "hide" = "remove";
  export let batchSelection = false;
  export let selectedRowIds: string[] = [];
  export let filteredRowIds: readonly string[] = [];
  export let rows = [
    { id: "a", name: "Zebra", protocol: "HTTP" },
    { id: "b", name: "Alpha", protocol: "HTTP" },
    { id: "c", name: "Mango", protocol: "FTP" },
    { id: "d", name: "Bravo", protocol: "SSH" },
  ];

  function addFilter() {
    // A list can be changed in place.
    (filters as unknown[]).push({ key: "name", op: "eq", values: ["Mango"] });
    filters = filters;
  }
</script>

<DataTable
  sortable
  headers={[
    { key: "name", value: "Name" },
    { key: "protocol", value: "Protocol" },
  ]}
  {rows}
  {filters}
  {filterMode}
  {batchSelection}
  bind:selectedRowIds
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows bind:filteredRowIds />
    </ToolbarContent>
  </Toolbar>
</DataTable>

<button type="button" on:click={addFilter}>Add a filter</button>
<output>{filteredRowIds.join()}</output>
<output data-testid="selected">{selectedRowIds.join()}</output>
