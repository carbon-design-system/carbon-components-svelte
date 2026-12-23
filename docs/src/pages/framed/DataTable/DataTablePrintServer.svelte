<script>
  import {
    Button,
    DataTable,
    Pagination,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";

  // Simulate a server that returns one page of orders, or all of them.
  const orders = Array.from({ length: 60 }, (_, i) => ({
    id: `PO-${1000 + i}`,
    supplier: ["Acme Metals", "Globex Tools", "Initech Paper"][i % 3],
    status: i % 4 === 0 ? "In review" : "Approved",
  }));
  async function fetchOrders(start = 0, end = orders.length) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return orders.slice(start, end);
  }

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
  ];

  let dataTable;
  let page = 1;
  let pageSize = 5;
  let rows = orders.slice(0, pageSize);
  let loading = false;

  async function load() {
    rows = await fetchOrders((page - 1) * pageSize, page * pageSize);
  }

  async function print() {
    loading = true;
    try {
      await dataTable.printRows();
    } finally {
      loading = false;
    }
  }
</script>

<DataTable
  bind:this={dataTable}
  title="Purchase orders"
  print={{ rows: () => fetchOrders() }}
  {headers}
  {rows}
>
  <Toolbar>
    <ToolbarContent>
      <Button {loading} on:click={print}>Print all orders</Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>
<Pagination
  totalItems={orders.length}
  pageSizes={[5, 10, 20]}
  bind:page
  bind:pageSize
  on:change={load}
/>
