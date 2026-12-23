<script>
  import {
    Button,
    DataTable,
    EmptyState,
    TableFilters,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
    {
      key: "amount",
      value: "Amount, USD",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
  ];
  const rows = [
    ["PO-48213", "Halden Components", "Approved", 18400],
    ["PO-48212", "Meridian Freight", "Draft", 5200],
    ["PO-48211", "Kestrel Data Centers", "Approved", 42100],
    ["PO-48210", "Orsa Cabling", "Delivered", 2900],
    ["PO-48209", "Lindqvist Power", "Delivered", 27300],
    ["PO-48208", "Kestrel Data Centers", "Draft", 36800],
  ].map(([id, supplier, status, amount]) => ({ id, supplier, status, amount }));

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter>} */
  let filters = [
    { key: "status", op: "eq", values: ["Approved", "Draft"] },
    { key: "amount", op: "gte", values: [10000] },
  ];
</script>

<DataTable title="Purchase orders" {headers} {rows} bind:filters>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows placeholder="Find an order" />
    </ToolbarContent>
  </Toolbar>
  <TableFilters />
  <EmptyState
    slot="noResults"
    size="sm"
    titleText="No orders match"
    subtitleText="Remove a filter or change the search."
  >
    <Button
      size="small"
      kind="tertiary"
      on:click={() => {
        filters = [];
      }}>Clear filters</Button
    >
  </EmptyState>
</DataTable>
