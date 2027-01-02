<script lang="ts">
  import { DataTable, ExpandableTile } from "carbon-components-svelte";
  import BubbleLink from "./BubbleLink.svelte";

  const headers = [
    { key: "site" as const, value: "Data center" },
    { key: "note" as const, value: "Note" },
  ];
  const rows = [
    { id: "row", site: "Dallas", note: "" },
    { id: "selected", site: "Madrid", note: "" },
    { id: "highlighted", site: "Osaka", note: "" },
  ];
</script>

<div style:padding="2rem">
  <BubbleLink place="page" />
  <DataTable
    {headers}
    {rows}
    batchSelection
    selectedRowIds={["selected"]}
    highlightedRowIds={["highlighted"]}
  >
    <svelte:fragment slot="cell" let:row let:cell>
      {#if cell.key === "note"}
        <BubbleLink place={row.id} />
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
  <ExpandableTile hasInteractiveContent expanded>
    <div slot="above"><BubbleLink place="tile" /></div>
    <div slot="below">Three runs</div>
  </ExpandableTile>
</div>
