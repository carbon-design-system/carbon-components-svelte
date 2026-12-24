<script lang="ts">
  import {
    ActionBarButton,
    CodeSnippet,
    DataTable,
    Figure,
    Prose,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import "carbon-components-svelte/css/prose.css";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import Printer from "carbon-icons-svelte/lib/Printer.svelte";

  // `?actions=4` adds more actions than fit beside the title on a phone.
  const manyActions = new URLSearchParams(location.search).has("actions");

  const headers = [
    { key: "node", value: "Node" },
    { key: "region", value: "Region" },
    { key: "peak", value: "Peak memory" },
    { key: "limit", value: "Limit" },
  ] as const;
  const rows = [
    ["worker-fra-03", "Frankfurt", "7.6 GiB"],
    ["worker-fra-07", "Frankfurt", "7.4 GiB"],
    ["worker-ams-01", "Amsterdam", "5.9 GiB"],
    ["worker-ams-04", "Amsterdam", "5.7 GiB"],
    ["worker-fra-01", "Frankfurt", "5.2 GiB"],
    ["worker-dub-02", "Dublin", "4.8 GiB"],
    ["worker-dub-05", "Dublin", "4.6 GiB"],
  ].map(([node, region, peak]) => ({
    id: node,
    node,
    region,
    peak,
    limit: "8 GiB",
  }));
  const csv = rows.map((row) => `${row.node},${row.peak}`).join("\n");
</script>

<div style="padding: 1rem">
  <Prose>
    <p>Two of the twelve nodes come close to their limit each night:</p>
    <Figure
      data-testid="table"
      titleText="Highest memory in 7 days"
      descriptionText="Top 5 of 7 nodes"
      expandedDescriptionText="All 7 nodes, 15 to 22 December"
      copyText={csv}
    >
      <svelte:fragment slot="actions">
        <ActionBarButton icon={Printer} labelText="Print" />
        {#if manyActions}
          <ActionBarButton icon={Filter} labelText="Filter" />
          <ActionBarButton icon={Printer} labelText="Print all" />
        {/if}
      </svelte:fragment>
      <DataTable size="short" {headers} rows={rows.slice(0, 5)} />
      <DataTable slot="expanded" sortable {headers} {rows}>
        <Toolbar>
          <ToolbarContent>
            <ToolbarSearch
              persistent
              shouldFilterRows
              placeholder="Search nodes"
            />
          </ToolbarContent>
        </Toolbar>
      </DataTable>
    </Figure>
    <p>To follow it yourself, use this query:</p>
    <Figure titleText="PromQL" copyText="max_over_time(node_memory[7d])">
      <CodeSnippet
        type="multi"
        hideCopyButton
        code="max_over_time(node_memory[7d])"
      />
    </Figure>
    <p>The rows of the batch job wait for each other:</p>
    <Figure
      data-testid="wide"
      scrollable
      titleText="Steps of the nightly billing export, from the first query to the upload"
      copyText="wide"
    >
      <svelte:fragment slot="actions">
        <ActionBarButton icon={Filter} labelText="Filter" />
        <ActionBarButton icon={Printer} labelText="Print" />
      </svelte:fragment>
      <svg width="900" height="80" viewBox="0 0 900 80" aria-hidden="true">
        {#each [0, 230, 460, 690] as x (x)}
          <rect {x} y="8" width="200" height="64" fill="#4589ff" />
        {/each}
      </svg>
    </Figure>
    <p>It ends before the first report opens.</p>
  </Prose>
</div>
