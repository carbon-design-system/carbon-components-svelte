<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { id: string; name: string };

  export let rows: Row[] = [];
  export let loading = false;
  export let batchSelection = false;
  export let radio = false;
  export let groupBy: ComponentProps<DataTable>["groupBy"] = undefined;
  export let selectedRowIds: string[] = [];
  export let sortKey: ComponentProps<DataTable>["sortKey"] = null;
  export let sortDirection: ComponentProps<DataTable>["sortDirection"] = "none";

  const headers: ComponentProps<DataTable>["headers"] = [
    { key: "name", value: "Name" },
  ];
</script>

<form data-testid="form">
  <DataTable
    externalSort
    sortable
    inputName="server"
    emptyText="No servers"
    skeletonCount={3}
    {headers}
    {rows}
    {loading}
    {batchSelection}
    {radio}
    {groupBy}
    allowDeselect={radio}
    bind:selectedRowIds
    bind:sortKey
    bind:sortDirection
    on:sort={() => (loading = true)}
  />
</form>
