<script>
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableFilters from "carbon-components-svelte/DataTable/TableFilters.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarBatchActions from "carbon-components-svelte/DataTable/ToolbarBatchActions.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";

  const selected = new URLSearchParams(location.search).has("selected");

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
    ["PO-48209", "Lindqvist Power", "Draft", 27300],
  ].map(([id, supplier, status, amount]) => ({ id, supplier, status, amount }));

  let filters = [
    { key: "status", op: "eq", values: ["Approved", "Draft"] },
    { key: "amount", op: "between", values: [10000, 40000] },
    { key: "supplier", op: "contains", values: ["n"] },
  ];
</script>

{#each [{ id: "default" }, { id: "compact", size: "compact" }, { id: "narrow", width: "390px" }] as { id, size, width } (id)}
  <div data-testid={id} style:max-width={width ?? "960px"}>
    <DataTable
      {id}
      {size}
      {headers}
      {rows}
      batchSelection={selected}
      selectedRowIds={selected ? ["PO-48213", "PO-48211", "PO-48210"] : []}
      bind:filters
    >
      <Toolbar>
        {#if selected}
          <ToolbarBatchActions>
            <Button>Delete</Button>
          </ToolbarBatchActions>
        {/if}
        <ToolbarContent>
          <ToolbarSearch
            persistent
            shouldFilterRows
            placeholder="Find an order"
          />
        </ToolbarContent>
      </Toolbar>
      <TableFilters />
    </DataTable>
  </div>
{/each}

<style>
  div {
    margin-block-end: 2rem;
  }
</style>
