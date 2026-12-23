<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableColumnFilter from "carbon-components-svelte/DataTable/TableColumnFilter.svelte";
  import TableColumnMenu from "carbon-components-svelte/DataTable/TableColumnMenu.svelte";
  import type { ComponentProps } from "svelte";

  export let filters: ComponentProps<DataTable>["filters"] = [];
  export let options: ComponentProps<TableColumnFilter>["options"] = undefined;
  export let onFilter: (filters: unknown) => void = () => {};
  export let rows = [
    ["PO-1", "Kestrel", "Approved", true, 12000, "2026-12-01"],
    ["PO-2", "Meridian", "Draft", false, 9000, "2026-12-09"],
    ["PO-3", "Orsa", "Approved", false, 48000.5, "2026-12-14"],
    ["PO-4", "Vero", "", false, 700, "2026-12-20"],
  ].map(([id, supplier, status, urgent, amount, ordered]) => ({
    id,
    supplier,
    status,
    urgent,
    amount,
    ordered,
  }));

  const headers: ComponentProps<DataTable>["headers"] = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier", filter: "text" },
    { key: "status", value: "Status", filter: "list" },
    {
      key: "urgent",
      value: "Urgent",
      filter: "list",
      display: (urgent: boolean) => (urgent ? "Yes" : "No"),
    },
    { key: "amount", value: "Amount", filter: "number" },
    { key: "ordered", value: "Ordered", filter: "date" },
  ];
</script>

<DataTable
  {headers}
  {rows}
  bind:filters
  on:filter={({ detail }) => onFilter(detail.filters)}
>
  <svelte:fragment slot="headerMenu" let:header>
    <TableColumnMenu {header}>
      <TableColumnFilter slot="filter" {options} />
    </TableColumnMenu>
  </svelte:fragment>
</DataTable>
