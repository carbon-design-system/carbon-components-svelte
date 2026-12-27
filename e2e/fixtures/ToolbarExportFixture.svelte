<script lang="ts">
  import {
    Button,
    DataTable,
    Pagination,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
    ToolbarExport,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
  ] as const;
  const suppliers = ["Müller Metall", "Globex Tools", "Initech Paper"];
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: `PO-${1000 + i}`,
    supplier: suppliers[i % 3],
    status: i % 4 === 0 ? "In review" : "Approved",
  }));

  const params = new URLSearchParams(location.search);
  let selectedRowIds: string[] = params.has("selected")
    ? ["PO-1001", "PO-1002"]
    : [];
  let page = 1;
  let pageSize = 5;
</script>

<main style:padding="2rem" style:max-inline-size="48rem">
  <DataTable
    title="Purchase orders"
    sortable
    batchSelection
    {headers}
    {rows}
    {page}
    {pageSize}
    bind:selectedRowIds
  >
    <Toolbar>
      <ToolbarBatchActions>
        <ToolbarExport
          iconOnly={false}
          labelText="Export selected"
          rowScope="selected"
          filename="selected-orders"
        />
        <Button>Approve</Button>
      </ToolbarBatchActions>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
        <ToolbarExport
          filename="orders"
          formats={["csv", "tsv", "json"]}
          bom
          open={params.has("open")}
        />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
  <Pagination
    totalItems={rows.length}
    pageSizes={[5, 10]}
    bind:page
    bind:pageSize
  />
</main>
