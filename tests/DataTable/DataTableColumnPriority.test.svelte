<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { DataTableHeader } from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarColumnSettings from "carbon-components-svelte/DataTable/ToolbarColumnSettings.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import type { ComponentProps } from "svelte";

  type Row = { id: string; volume: string; size: number; copied: string };

  export let props: Partial<ComponentProps<DataTable<Row>>> = {};
  export let settings = false;
  export let onColumns: (shown: string[], dropped: string[]) => void = () => {};

  const rows: Row[] = [
    { id: "a", volume: "archive", size: 2048, copied: "Today" },
    { id: "b", volume: "ledger", size: 512, copied: "Yesterday" },
  ];
  export let headers: ReadonlyArray<DataTableHeader<Row>> = [
    { key: "volume", value: "Volume" },
    { key: "size", value: "Size", priority: 1, display: (gb) => `${gb} GB` },
    { key: "copied", value: "Last copy", priority: 2 },
  ];
</script>

<DataTable
  expandable
  expandedRowIds={["a"]}
  {headers}
  {rows}
  {...props}
  on:columns={({ detail }) =>
    onColumns(
      detail.shown.map(({ key }) => key),
      detail.dropped.map(({ key }) => key),
    )}
>
  {#if settings}
    <Toolbar>
      <ToolbarContent><ToolbarColumnSettings bind:headers /></ToolbarContent>
    </Toolbar>
  {/if}
  <svelte:fragment slot="expandedRow" let:row
    >About {row.volume}</svelte:fragment
  >
</DataTable>
