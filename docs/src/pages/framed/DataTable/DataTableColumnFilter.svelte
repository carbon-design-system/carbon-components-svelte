<script>
  import {
    DataTable,
    TableColumnFilter,
    TableColumnMenu,
    TableFilters,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const day = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableHeader>} */
  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier", filter: "text" },
    { key: "status", value: "Status", filter: "list" },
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
    ["Lindqvist Power", "Approved", "2026-12-14", 24900],
    ["Meridian Freight", "Delivered", "2026-12-12", 48800],
    ["Tamarack Cooling", "Draft", "2026-12-09", 48600],
    ["Halden Components", "Approved", "2026-12-01", 24100],
    ["Castell Office Supply", "Rejected", "2026-11-29", 48000],
    ["Kestrel Data Centers", "Delivered", "2026-11-24", 7300],
    ["Orsa Cabling", "Waiting for approval", "2026-11-18", 2900],
    ["Brightwater Security", "Approved", "2026-11-11", 15250],
  ].map(([supplier, status, ordered, amount], index) => ({
    id: `PO-${48210 - index}`,
    supplier,
    status,
    ordered,
    amount,
  }));

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [{ key: "status", op: "eq", values: ["Approved", "Draft"] }];
</script>

<DataTable sortable title="Purchase orders" {headers} {rows} bind:filters>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows placeholder="Find an order" />
    </ToolbarContent>
  </Toolbar>
  <TableFilters />
  <svelte:fragment slot="headerMenu" let:header>
    <TableColumnMenu {header}>
      <TableColumnFilter slot="filter" />
    </TableColumnMenu>
  </svelte:fragment>
</DataTable>
