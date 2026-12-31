<script lang="ts">
  import {
    Button,
    DataTable,
    Toolbar,
    ToolbarColumnSettings,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import type { DataTableHeader } from "carbon-components-svelte/DataTable/DataTable.svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);

  let width = Number(params.get("width") ?? 960);
  let rows = [
    {
      id: "a",
      volume: "archive-2025",
      used: "84%",
      size: "2,048 GB",
      reads: "120 per second",
      copied: "Today, 04:10",
    },
    {
      id: "b",
      volume: "customer-exports",
      used: "61%",
      size: "512 GB",
      reads: "48 per second",
      copied: "Yesterday, 23:45",
    },
    {
      id: "c",
      volume: "ledger-primary",
      used: "37%",
      size: "8,192 GB",
      reads: "2,310 per second",
      copied: "Today, 06:30",
    },
  ];
  const group = has("group") ? "Activity" : undefined;
  let headers: ReadonlyArray<DataTableHeader<(typeof rows)[number]>> = [
    {
      key: "volume",
      value: "Volume",
      width: params.get("column") ?? undefined,
    },
    { key: "used", value: "Used" },
    { key: "size", value: "Size", priority: 2 },
    { key: "reads", value: "Reads", priority: 3, group },
    { key: "copied", value: "Last copy", priority: 4, group },
  ];

  let events: string[] = [];
</script>

<main style="inline-size: {width}px; max-inline-size: 100%">
  <DataTable
    title="Volumes"
    sortable
    expandable
    batchSelection={has("select")}
    stickyHeader={has("sticky")}
    fixedLayout={has("fixed")}
    expandedRowIds={has("open") ? ["b"] : []}
    {headers}
    {rows}
    on:columns={({ detail }) => {
      events = [...events, detail.dropped.map(({ key }) => key).join()];
    }}
  >
    {#if has("toolbar")}
      <Toolbar>
        <ToolbarContent>
          <ToolbarSearch shouldFilterRows />
          <ToolbarColumnSettings bind:headers />
        </ToolbarContent>
      </Toolbar>
    {/if}
    <svelte:fragment slot="expandedRow" let:row>
      <p>
        {row.volume} is copied each night to the second site, and kept there for thirty-five
        days before the copy is removed.
      </p>
    </svelte:fragment>
  </DataTable>
</main>

{#if !has("plain")}
  <Button size="small" on:click={() => (width = 960)}>Widen</Button>
  <Button size="small" on:click={() => (width = 420)}>Narrow</Button>
  <Button
    size="small"
    on:click={() => {
      rows = rows.map((row) => ({ ...row, used: `${row.used} of the quota` }));
    }}
  >
    Longer text
  </Button>
  <output>{events.join(" | ")}</output>
{/if}
