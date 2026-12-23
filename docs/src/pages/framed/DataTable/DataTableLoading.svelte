<script>
  import {
    DataTable,
    InlineLoading,
    Pagination,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const headers = [
    { key: "order", value: "Order", width: "30%" },
    { key: "supplier", value: "Supplier", width: "40%" },
    { key: "amount", value: "Amount", width: "30%", columnAlign: "end" },
  ];

  // Mock data held by the server.
  const database = Array.from({ length: 15 }, (_, index) => ({
    id: `${index}`,
    order: `PO-${4120 + index}`,
    supplier: ["Northwind", "Contoso", "Fabrikam"][index % 3],
    amount: 1250 + ((index * 737) % 4000),
  }));

  let rows = [];
  let loading = true;
  let sortKey = "order";
  let sortDirection = "ascending";
  let page = 1;
  let pageSize = 5;
  let selectedRowIds = [];
  let timeout;

  // Simulate a slow request. A newer one replaces it.
  function load(key, direction, pageNumber, size) {
    clearTimeout(timeout);
    loading = true;
    timeout = setTimeout(() => {
      const sign = direction === "descending" ? -1 : 1;
      rows = [...database]
        .sort((a, b) => (a[key] < b[key] ? -sign : sign))
        .slice((pageNumber - 1) * size, pageNumber * size);
      loading = false;
    }, 1500);
  }

  $: load(sortKey ?? "order", sortDirection, page, pageSize);

  onMount(() => () => clearTimeout(timeout));
</script>

<DataTable
  title="Purchase orders"
  externalSort
  sortable
  batchSelection
  {loading}
  skeletonCount={pageSize}
  {headers}
  {rows}
  bind:selectedRowIds
  bind:sortKey
  bind:sortDirection
  on:sort={() => (page = 1)}
>
  <Toolbar>
    <ToolbarContent>
      {#if loading && rows.length > 0}
        <InlineLoading description="Updating" delay={300} aria-live="off" />
      {/if}
    </ToolbarContent>
  </Toolbar>
</DataTable>
<Pagination
  bind:page
  bind:pageSize
  totalItems={database.length}
  pageSizes={[5, 10]}
/>
