<script>
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableColumnFilter from "carbon-components-svelte/DataTable/TableColumnFilter.svelte";
  import TableColumnMenu from "carbon-components-svelte/DataTable/TableColumnMenu.svelte";
  import TableFilters from "carbon-components-svelte/DataTable/TableFilters.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";

  const day = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier", filter: "list" },
    { key: "status", value: "Status", filter: "list" },
    { key: "requester", value: "Requester", filter: "text" },
    {
      key: "ordered",
      value: "Ordered",
      filter: "date",
      display: (date) => day.format(new Date(date)),
    },
    {
      key: "amount",
      value: "Amount, USD",
      filter: "number",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
  ];
  const rows = [
    ["Lindqvist Power", "Approved", "Ana Silva", "2026-12-14", 24900],
    ["Meridian Freight", "Delivered", "Priya Rao", "2026-12-12", 48800],
    ["Tamarack Cooling", "Draft", "Yusuf Demir", "2026-12-09", 48600],
    ["Halden Components", "Approved", "Yusuf Demir", "2026-12-01", 24100],
    ["Castell Office Supply", "Rejected", "Mei Tan", "2026-11-29", 48000],
    ["Kestrel Data Centers", "Delivered", "Kofi Mensah", "2026-11-24", 7300],
    ["Orsa Cabling", "Waiting for approval", "Mei Tan", "2026-11-18", 2900],
    ["Brightwater Security", "Approved", "Ana Silva", "2026-11-11", 15250],
  ].map(([supplier, status, requester, ordered, amount], index) => ({
    id: `PO-${48210 - index}`,
    supplier,
    status,
    requester,
    ordered,
    amount,
  }));

  let filters = [
    { key: "status", op: "eq", values: ["Approved", "Draft"] },
    { key: "ordered", op: "gte", values: ["2026-12-01"] },
  ];
</script>

<div>
  <DataTable sortable {headers} {rows} bind:filters>
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch
          persistent
          shouldFilterRows
          placeholder="Find an order"
        />
      </ToolbarContent>
    </Toolbar>
    <TableFilters />
    <svelte:fragment slot="headerMenu" let:header>
      <TableColumnMenu {header}>
        <TableColumnFilter slot="filter" locale="en-US" />
      </TableColumnMenu>
    </svelte:fragment>
  </DataTable>
</div>

<style>
  div {
    min-block-size: 40rem;
  }
</style>
