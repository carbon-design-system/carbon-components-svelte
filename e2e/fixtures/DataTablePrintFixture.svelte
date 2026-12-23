<script lang="ts">
  import {
    Button,
    DataTable,
    Pagination,
    Tag,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const q = new URLSearchParams(location.search);

  const suppliers = [
    "Acme Metals",
    "Globex Tools",
    "Initech Paper",
    "Umbra Logistics",
  ];
  const statuses = ["Approved", "In review", "Ordered"];
  const sites = ["Poughkeepsie", "Rochester", "Dublin"];
  const rows = Array.from({ length: 200 }, (_, i) => ({
    id: `PO-${1000 + i}`,
    supplier: suppliers[i % 4],
    status: statuses[i % 3],
    requester: ["Ana Silva", "Kofi Mensah", "Mei Tan"][i % 3],
    ordered: `2026-${String(12 - Math.floor(i / 20)).padStart(2, "0")}-15`,
    amount: 1200 + ((i * 37) % 90) * 25,
    site: sites[i % 3],
    center: `CC-${4100 + (i % 7)}`,
    terms: `${30 + (i % 3) * 15} days`,
    contract: `MA-2026-${100 + i}`,
    due: `2027-01-${String(1 + (i % 28)).padStart(2, "0")}`,
  }));
  const usd = (value: number) => value.toLocaleString("en-US");
  const total = usd(rows.reduce((sum, row) => sum + row.amount, 0));
  const headers = [
    { key: "id", value: "Order", print: 80 },
    { key: "supplier", value: "Supplier", print: 152 },
    { key: "status", value: "Status" },
    { key: "requester", value: "Requester" },
    { key: "ordered", value: "Ordered", print: 96 },
    { key: "amount", value: "Amount, USD", columnAlign: "end", display: usd },
    { key: "site", value: "Site", print: 128 },
    { key: "center", value: "Cost center", print: 88 },
    { key: "terms", value: "Terms", print: 72 },
    { key: "contract", value: "Contract", print: 112 },
    { key: "due", value: "Due", print: 96 },
  ] as const;

  let page = 1;
  let pageSize = 10;
  const print: ComponentProps<DataTable<(typeof rows)[number]>>["print"] = {
    title: "Purchase orders",
    about: "all sites, 2026",
    wide: q.has("turn") ? "turn" : "split",
  };
  let dataTable: DataTable<(typeof rows)[number]>;
</script>

<h1>Orders</h1>
<DataTable
  bind:this={dataTable}
  batchSelection
  sortable
  size="short"
  {headers}
  {rows}
  {page}
  {pageSize}
  {print}
>
  <Toolbar>
    <ToolbarContent>
      <Button on:click={() => dataTable.printRows()}>Print</Button>
    </ToolbarContent>
  </Toolbar>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "status"}
      <Tag size="sm">{cell.value}</Tag>
    {:else}
      {cell.display ? cell.display(cell.value, row) : cell.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="footerCell" let:header let:index>
    {#if header.key === "amount"}
      {total}
    {:else if index === 0}
      Total
    {/if}
  </svelte:fragment>
</DataTable>
<Pagination totalItems={rows.length} bind:page bind:pageSize />
