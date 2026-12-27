<svelte:options accessors />

<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableColumnMenu from "carbon-components-svelte/DataTable/TableColumnMenu.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSortBy from "carbon-components-svelte/DataTable/ToolbarSortBy.svelte";
  import type { ComponentProps } from "svelte";

  type Rule = { key: string; direction: "ascending" | "descending" };

  export let sortBy: ReadonlyArray<Rule> | undefined = undefined;
  export let table: Partial<ComponentProps<DataTable>> = {};
  export let menu = false;
  export let onSort: (event: CustomEvent) => void = () => {};
  export let onClose: (trigger: string) => void = () => {};

  const headers = [
    { key: "region", value: "Region" },
    { key: "owner", value: "Owner" },
    { key: "cost", value: "Cost" },
  ];
  const rows = [
    { id: "a", region: "West", owner: "Ana", cost: 5 },
    { id: "b", region: "East", owner: "Ben", cost: 9 },
    { id: "c", region: "West", owner: "Ben", cost: 7 },
    { id: "d", region: "East", owner: "Ana", cost: 2 },
  ];
</script>

<DataTable sortable {headers} {rows} {...table} bind:sortBy on:sort={onSort}>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSortBy
        columnTypes={{ owner: "date" }}
        on:close={({ detail }) => onClose(detail.trigger)}
      />
    </ToolbarContent>
  </Toolbar>
  <svelte:fragment slot="headerMenu" let:header>
    {#if menu}<TableColumnMenu {header} />{/if}
  </svelte:fragment>
</DataTable>
