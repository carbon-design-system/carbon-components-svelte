<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import InlineLoading from "carbon-components-svelte/InlineLoading/InlineLoading.svelte";

  const headers = [
    { key: "order", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "amount", value: "Amount", columnAlign: "end" },
  ] as const;
  const rows = Array.from({ length: 3 }, (_, index) => ({
    id: `po-${index + 1}`,
    order: `PO-${4120 + index}`,
    supplier: ["Northwind", "Contoso", "Fabrikam"][index % 3],
    amount: `$${(index + 1) * 1250}`,
  }));
</script>

<main>
  <h1>Loading tables</h1>
  <DataTable
    data-testid="first"
    title="First load"
    headingLevel={2}
    loading
    sortable
    batchSelection
    skeletonCount={3}
    {headers}
  />
  <DataTable
    data-testid="slot"
    title="First load with its own content"
    headingLevel={2}
    loading
    {headers}
  >
    <svelte:fragment slot="loading">Getting orders from the ERP</svelte:fragment
    >
  </DataTable>
  <DataTable
    data-testid="refresh"
    title="Refresh"
    headingLevel={2}
    loading
    sortable
    externalSort
    batchSelection
    selectedRowIds={["po-1"]}
    {headers}
    {rows}
  >
    <Toolbar>
      <ToolbarContent>
        <InlineLoading description="Updating" aria-live="off" />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
  <DataTable
    data-testid="radio"
    title="Refresh with radio buttons"
    headingLevel={2}
    loading
    radio
    selectedRowIds={["po-1"]}
    size="short"
    {headers}
    {rows}
  />
</main>
