<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarExport from "carbon-components-svelte/DataTable/ToolbarExport.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { id: string; name: string; port: number };

  /** Props for ToolbarExport. */
  export let menu: Record<string, unknown> = {};
  export let selectedRowIds: string[] = [];
  export let groupBy: ComponentProps<DataTable<Row>>["groupBy"] = undefined;
  export let pageSize = 0;
  export let page = 1;
  export let filterMode: "remove" | "hide" = "remove";
  export let onExport: ((event: CustomEvent) => void) | undefined = undefined;

  const headers = [
    { key: "id", value: "Id", columnHidden: true },
    { key: "port", value: "Port" },
    { key: "name", value: "Name", columnPinned: "start" },
    { key: "menu", empty: true, value: "Actions" },
  ] as const;
  const rows: Row[] = [
    { id: "a", name: "Cherry", port: 1 },
    { id: "b", name: "Apple", port: 2 },
    { id: "c", name: "Banana", port: 1 },
    { id: "d", name: "Date", port: 2 },
  ];
</script>

<DataTable
  {headers}
  {rows}
  {groupBy}
  {pageSize}
  {page}
  {filterMode}
  sortable
  selectable
  sortKey="name"
  sortDirection="ascending"
  bind:selectedRowIds
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
      <ToolbarExport
        filename="fruit"
        {...menu}
        on:export={(event) => onExport?.(event)}
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
