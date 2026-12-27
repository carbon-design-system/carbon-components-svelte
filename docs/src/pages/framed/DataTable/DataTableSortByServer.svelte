<script>
  import {
    DataTable,
    Toolbar,
    ToolbarContent,
    ToolbarSortBy,
  } from "carbon-components-svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "warehouse", value: "Warehouse" },
    { key: "supplier", value: "Supplier" },
    { key: "total", value: "Total", kind: "number" },
    { key: "due", value: "Due" },
  ];

  // Mock data held by the server.
  const database = [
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

  let rows = database;
  let loading = false;
  let request = 0;
  /** @type {ReadonlyArray<import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableSortRule>} */
  let sortBy = [
    { key: "warehouse", direction: "ascending" },
    { key: "due", direction: "ascending" },
  ];

  // Simulate a request such as `/orders?sort=warehouse,-total`.
  function fetchOrders(sort) {
    const keys = sort.split(",").filter(Boolean);
    const sorted = [...database].sort((a, b) => {
      for (const item of keys) {
        const key = item.replace("-", "");
        if (a[key] === b[key]) continue;
        return a[key] < b[key] === item.startsWith("-") ? 1 : -1;
      }
      return 0;
    });
    return new Promise((resolve) => {
      setTimeout(() => resolve(sorted), 250);
    });
  }

  async function load(sortBy) {
    const id = ++request;
    loading = true;
    const next = await fetchOrders(
      sortBy
        .map(
          ({ key, direction }) => (direction === "descending" ? "-" : "") + key,
        )
        .join(","),
    );
    // A newer request replaced this one: keep its rows.
    if (id !== request) return;
    rows = next;
    loading = false;
  }

  $: load(sortBy);
</script>

<DataTable
  title="Purchase orders"
  sortable
  externalSort
  {loading}
  {headers}
  {rows}
  bind:sortBy
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSortBy columnTypes={{ due: "date" }} />
    </ToolbarContent>
  </Toolbar>
</DataTable>
