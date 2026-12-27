<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableColumnMenu from "carbon-components-svelte/DataTable/TableColumnMenu.svelte";
  import type { ComponentProps } from "svelte";

  type Headers = NonNullable<ComponentProps<DataTable>["headers"]>;

  const arrange = new URLSearchParams(location.search).has("arrange");

  const rows = [
    {
      id: "4100",
      name: "Sales, Germany",
      region: "EMEA",
      plan: 3110,
      actual: 3020,
      closed: new Date(2026, 8, 30),
    },
    {
      id: "4200",
      name: "Support, Canada",
      region: "Americas",
      plan: 1260,
      actual: 1190,
      closed: new Date(2026, 8, 28),
    },
    {
      id: "4300",
      name: "Marketing, Japan",
      region: "Asia Pacific",
      plan: 2875,
      actual: 2790,
      closed: new Date(2026, 9, 2),
    },
  ];
  const day = (value: Date) => value.toLocaleDateString("en-US");

  let headers: Headers = [
    { key: "name", value: "Cost center" },
    { key: "region", value: "Region" },
    { key: "closed", value: "Closed", display: day },
    { key: "plan", value: "Q3 plan", columnAlign: "end" },
    { key: "actual", value: "Q3 actual", columnAlign: "end" },
  ];
  let groupBy: ComponentProps<DataTable>["groupBy"];

  const grouped: Headers = [
    { key: "name", value: "Cost center" },
    { key: "region", value: "Region" },
    { key: "plan", value: "Plan", columnAlign: "end", group: "Q3" },
    { key: "actual", value: "Actual", columnAlign: "end", group: "Q3" },
  ];
</script>

<main>
  <h1>Header menu</h1>
  <DataTable
    data-testid="main"
    title="Cost centers"
    headingLevel={2}
    sortable
    sortKey="plan"
    sortDirection="descending"
    resizable={arrange}
    {headers}
    {rows}
    {groupBy}
  >
    <svelte:fragment slot="headerMenu" let:header>
      <TableColumnMenu
        {header}
        groupable={header.key === "region"}
        pinnable={arrange}
        movable={arrange}
        bind:headers
        bind:groupBy
      />
    </svelte:fragment>
  </DataTable>
  <DataTable
    data-testid="unsortable"
    title="Without sorting"
    headingLevel={2}
    {headers}
    {rows}
  >
    <svelte:fragment slot="headerMenu" let:header>
      <TableColumnMenu {header} bind:headers />
    </svelte:fragment>
  </DataTable>
  {#each ["short", "tall"] as const as size (size)}
    <DataTable
      data-testid={size}
      title="Size {size}"
      headingLevel={2}
      sortable
      sortKey="region"
      sortDirection="ascending"
      {size}
      {headers}
      {rows}
    >
      <svelte:fragment slot="headerMenu" let:header>
        {#if header.key !== "name"}<TableColumnMenu {header} />{/if}
      </svelte:fragment>
    </DataTable>
  {/each}
  <DataTable
    data-testid="grouped"
    title="Header groups in a sticky header"
    headingLevel={2}
    sortable
    stickyHeader
    batchSelection
    headers={grouped}
    {rows}
  >
    <svelte:fragment slot="headerMenu" let:header>
      <TableColumnMenu {header} />
    </svelte:fragment>
  </DataTable>
</main>
