<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { DataTableHeader } from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    id: string;
    name: string;
    cost: number;
    owner: { team: string };
  };

  export let props: Partial<ComponentProps<DataTable<Row>>> = {};
  export let footer = false;
  export let summary = false;

  let dataTable: DataTable<Row>;
  export const printRows = () => dataTable.printRows();

  const rows = [
    { id: "a", name: "Payments", cost: 300, owner: { team: "Core" } },
    { id: "b", name: "Search", cost: 100, owner: { team: "Data" } },
    { id: "c", name: "Billing", cost: 200, owner: { team: "Core" } },
  ];
  let headers: ReadonlyArray<DataTableHeader<Row>>;
  $: headers = [
    { key: "name", value: "Name" },
    {
      key: "cost",
      value: "Cost",
      columnAlign: "end",
      summary: summary ? "sum" : undefined,
      display: (cost: number) => `$${cost}`,
    },
    { key: "id", value: "Id", columnHidden: true },
    { key: "owner.team", value: "Team" },
    { key: "menu", empty: true },
  ];
</script>

{#if footer}
  <DataTable bind:this={dataTable} batchSelection {headers} {rows} {...props}>
    <svelte:fragment slot="footerCell" let:header>
      {header.key === "name" ? "Total" : header.key === "cost" ? "$600" : ""}
    </svelte:fragment>
  </DataTable>
{:else}
  <DataTable bind:this={dataTable} {headers} {rows} {...props}>
    <svelte:fragment slot="cell" let:cell>
      <button type="button">{cell.value}</button>
    </svelte:fragment>
  </DataTable>
{/if}
