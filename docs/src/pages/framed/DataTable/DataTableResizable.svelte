<script>
  import {
    Button,
    DataTable,
    LocalStorage,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";

  /** @type {Record<string, number>} */
  let columnWidths = {};

  const headers = [
    { key: "id", value: "Order", minWidth: "6rem", maxWidth: 160 },
    { key: "supplier", value: "Supplier" },
    { key: "project", value: "Project" },
    { key: "status", value: "Status", columnResizable: false },
    {
      key: "amount",
      value: "Amount, USD",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
  ];
  const rows = [
    ["PO-48213", "Halden Components", "Data center refresh", "Approved", 18400],
    ["PO-48212", "Meridian Freight", "Inbound shipping", "Draft", 5200],
    ["PO-48211", "Kestrel Data Centers", "Colocation, Oslo", "Approved", 42100],
    ["PO-48210", "Orsa Cabling", "Office move", "Delivered", 2900],
    ["PO-48209", "Lindqvist Power", "Backup generators", "Delivered", 27300],
  ].map(([id, supplier, project, status, amount]) => ({
    id,
    supplier,
    project,
    status,
    amount,
  }));
</script>

<LocalStorage key="orders-column-widths" bind:value={columnWidths} />

<DataTable
  title="Purchase orders"
  resizable
  sortable
  bind:columnWidths
  {headers}
  {rows}
>
  <Toolbar>
    <ToolbarContent>
      <Button
        kind="ghost"
        disabled={Object.keys(columnWidths).length === 0}
        on:click={() => {
          columnWidths = {};
        }}
      >
        Reset widths
      </Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>
