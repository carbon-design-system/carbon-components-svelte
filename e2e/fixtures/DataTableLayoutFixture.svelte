<script lang="ts">
  import { DataTable } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "region", value: "Region" },
    { key: "cost", value: "Cost", columnAlign: "end" },
  ] as const;
  const rows = [
    {
      id: "a",
      name: "Load test orders with 200 lines before each release",
      region: "Dallas",
      cost: 68,
    },
    { id: "b", name: "Payments", region: "Madrid", cost: 1966 },
  ];
  const sortHeaders = [
    { key: "name", value: "Name" },
    { key: "cost", value: "Approved plan for the year", width: "8rem" },
  ] as const;
  const fixedFirstHeaders = [
    { key: "name", value: "Name", sort: false },
    { key: "cost", value: "Cost" },
  ] as const;
  const longWordHeaders = [
    { key: "name", value: "Name" },
    { key: "region", value: "Region", columnAlign: "end" },
    { key: "cost", value: "Unterschiedsbetragsberechnung", columnAlign: "end" },
  ] as const;
  const narrowHeaders = [
    { key: "quantity", value: "Quantity", width: "6.25rem", kind: "number" },
    { key: "state", value: "State", width: "5rem", columnAlign: "end" },
    { key: "due", value: "Next review", width: "6.5rem" },
  ] as const;
  const narrowRows = [{ id: 1, quantity: 24, state: "Open", due: "Jan 12" }];
  const wideHeaders = [
    ...headers,
    { key: "id", value: "Reference of the service" },
    { key: "menu", empty: true, value: "Actions" },
  ] as const;
</script>

<div data-testid="wrapped" style="width: 300px">
  <DataTable {headers} {rows} />
</div>

<div data-testid="narrow" style="width: 240px; white-space: nowrap">
  <DataTable batchSelection size="sm" headers={wideHeaders} {rows} />
</div>

<div data-testid="sticky-footer" style="max-width: 600px">
  <DataTable stickyHeader {headers} {rows}>
    <svelte:fragment slot="footerCell" let:header>
      {header.key === "cost" ? "2,034" : ""}
    </svelte:fragment>
  </DataTable>
</div>

<div data-testid="footer-sizes" style="max-width: 600px">
  {#each ["compact", "short", "medium", undefined, "tall"] as const as size}
    <DataTable
      {size}
      headers={[{ key: "region", value: "Region" }, headers[2]]}
      {rows}
    >
      <svelte:fragment slot="footerCell" let:header>
        {header.key === "cost" ? "2,034" : "Total"}
      </svelte:fragment>
    </DataTable>
  {/each}
</div>

<div data-testid="tall-sort" style="max-width: 600px">
  <DataTable
    size="tall"
    sortable
    sortKey="cost"
    sortDirection="ascending"
    {headers}
    {rows}
  />
</div>

<div data-testid="long-word" style="width: 300px">
  {#each [true, false] as sortable}
    <DataTable
      fixedLayout
      {sortable}
      sortKey={sortable ? "cost" : undefined}
      sortDirection={sortable ? "descending" : undefined}
      headers={longWordHeaders}
      {rows}
    />
  {/each}
</div>

{#each ["ltr", "rtl"] as const as dir}
  <div data-testid="narrow-sort-{dir}" {dir} style="width: 284px">
    {#each ["quantity", "state", "due"] as const as sortKey}
      <DataTable
        fixedLayout
        sortable
        {sortKey}
        sortDirection="descending"
        headers={narrowHeaders}
        rows={narrowRows}
      />
    {/each}
  </div>
{/each}

<div data-testid="expand-select" style="max-width: 600px">
  {#each [sortHeaders, fixedFirstHeaders] as headers}
    <DataTable sortable expandable batchSelection fixedLayout {headers} {rows}>
      <svelte:fragment slot="expandedRow" let:row>{row.region}</svelte:fragment>
    </DataTable>
  {/each}
</div>
