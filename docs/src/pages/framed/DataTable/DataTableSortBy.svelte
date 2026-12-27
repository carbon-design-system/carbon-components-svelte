<script>
  import {
    DataTable,
    Toolbar,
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
    ["PO-1044", "Hamburg", "Müller Metall", 27900, "2027-01-11"],
    ["PO-1045", "Rotterdam", "Globex Tools", 48200, "2027-01-09"],
    ["PO-1046", "Gdańsk", "Initech Paper", 9450, "2027-01-17"],
    ["PO-1047", "Hamburg", "Initech Paper", 5320, "2027-01-30"],
  ].map(([id, warehouse, supplier, total, due]) => ({
    id,
    warehouse,
    supplier,
    total,
    due,
  }));

  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableSortRule>} */
  let sortBy = [
    { key: "warehouse", direction: "ascending" },
    { key: "total", direction: "descending" },
  ];
</script>

<DataTable title="Purchase orders" sortable {headers} {rows} bind:sortBy>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
      <ToolbarSortBy columnTypes={{ due: "date" }} />
    </ToolbarContent>
  </Toolbar>
</DataTable>
