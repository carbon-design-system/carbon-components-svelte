<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableColumnMenu from "carbon-components-svelte/DataTable/TableColumnMenu.svelte";
  import type { ComponentProps } from "svelte";

  type Headers = NonNullable<ComponentProps<DataTable>["headers"]>;

  export let headers: Headers = [
    { key: "name", value: "Cost center" },
    { key: "region", value: "Region" },
    { key: "closed", value: "Closed", display: (day: Date) => day.getDate() },
    { key: "plan", value: "Q3 plan" },
  ];
  export let sortable = true;
  export let sortAlways = false;
  export let cancelSort = false;
  export let hideable = true;
  export let movable = false;
  export let resizable = false;
  export let onsort: (detail: unknown) => void = () => {};
  export let onheader: (key: string) => void = () => {};
  export let onchange: (hidden: string[]) => void = () => {};

  const rows = [
    {
      id: "a",
      name: "Sales",
      region: "EMEA",
      closed: new Date(2026, 8, 30),
      plan: 20,
    },
    {
      id: "b",
      name: "Support",
      region: "Americas",
      closed: new Date(2026, 8, 28),
      plan: 100,
    },
  ];
  let groupBy: ComponentProps<DataTable>["groupBy"];
</script>

<DataTable
  {headers}
  {rows}
  {sortable}
  {resizable}
  {sortAlways}
  {groupBy}
  on:sort={(event) => {
    onsort(event.detail);
    if (cancelSort) event.preventDefault();
  }}
  on:click:header={({ detail }) => onheader(detail.header.key)}
>
  <svelte:fragment slot="headerMenu" let:header>
    {#if hideable}
      <TableColumnMenu
        {header}
        groupable={header.key === "region"}
        pinnable={movable}
        {movable}
        bind:headers
        bind:groupBy
        on:change={({ detail }) => onchange(detail.settings.hidden)}
      />
    {:else}
      <TableColumnMenu {header} />
    {/if}
  </svelte:fragment>
</DataTable>
