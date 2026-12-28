<script>
  import {
    Button,
    DataTable,
    Slider,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
    ToolbarSearch,
    ToolbarSortBy,
  } from "carbon-components-svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "warehouse", value: "Warehouse" },
    { key: "supplier", value: "Supplier" },
    { key: "total", value: "Total", kind: "number" },
    { key: "due", value: "Due" },
  ];

  const rows = [
    ["PO-1041", "Rotterdam", "Müller Metall", 48200, "2027-01-14"],
    ["PO-1042", "Hamburg", "Globex Tools", 12640, "2027-01-08"],
    ["PO-1043", "Rotterdam", "Initech Paper", 3180, "2027-01-20"],
  ].map(([id, warehouse, supplier, total, due]) => ({
    id,
    warehouse,
    supplier,
    total,
    due,
  }));

  let width = 50;
  let selectedRowIds = [];
</script>

<Slider
  labelText="Width of the table (%)"
  hideTextInput
  min={30}
  max={100}
  bind:value={width}
/>

<div style:max-width="{width}%" style:margin-block="1.5rem">
  <DataTable
    title="Purchase orders"
    stacked
    sortable
    batchSelection
    bind:selectedRowIds
    {headers}
    {rows}
  >
    <Toolbar>
      <ToolbarBatchActions>
        <Button>Approve</Button>
      </ToolbarBatchActions>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
        <ToolbarSortBy columnTypes={{ due: "date" }} />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</div>
