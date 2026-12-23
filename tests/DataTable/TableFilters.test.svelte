<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableFilters from "carbon-components-svelte/DataTable/TableFilters.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";
  import type { ComponentProps } from "svelte";

  export let filters: ComponentProps<DataTable>["filters"] = [];
  export let externalFilter = false;
  export let cancel = false;
  export let filterText: ComponentProps<TableFilters>["filterText"] = undefined;
  export let onFilter: (keys: string) => void = () => {};
  export let rows = [
    { id: "PO-1", supplier: "Kestrel", status: "Approved", amount: 12000 },
    { id: "PO-2", supplier: "Meridian", status: "Approved", amount: 9000 },
    { id: "PO-3", supplier: "Orsa", status: "Draft", amount: 48000 },
  ];

  const headers: ComponentProps<DataTable>["headers"] = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status", columnHidden: true },
    {
      key: "amount",
      value: "Amount, USD",
      display: (amount: number) => amount.toLocaleString("en-US"),
    },
  ];
</script>

<DataTable
  {headers}
  {rows}
  {externalFilter}
  emptyText="No orders yet"
  bind:filters
  on:filter={(event) => {
    if (cancel) event.preventDefault();
    onFilter(event.detail.filters.map((filter) => filter.key).join());
  }}
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
    </ToolbarContent>
  </Toolbar>
  <TableFilters {filterText} />
</DataTable>
<p>{filters?.map((filter) => filter.key).join()}</p>
