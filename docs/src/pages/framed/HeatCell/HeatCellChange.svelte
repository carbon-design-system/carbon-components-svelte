<script>
  import { DataTable } from "carbon-components-svelte";
  import { HeatCell, HeatLegend } from "carbon-components-svelte/viz";

  const headers = [
    { key: "site", value: "Data center" },
    {
      key: "used",
      value: "Used (%)",
      columnAlign: /** @type {const} */ ("end"),
    },
    {
      key: "change",
      value: "Since May",
      columnAlign: /** @type {const} */ ("end"),
    },
  ];

  const rows = [
    { id: "a", site: "Poughkeepsie", used: 80, change: -2 },
    { id: "b", site: "Rochester", used: 67, change: 3 },
    { id: "c", site: "Dallas", used: 91, change: -8 },
    { id: "d", site: "Toronto", used: 50, change: 0 },
    { id: "e", site: "Tokyo", used: 84, change: 11 },
  ];
</script>

<HeatLegend
  scale="change"
  labelText="Change in points"
  steps={[
    "6 or more down",
    "1 to 5 down",
    "No change",
    "1 to 5 up",
    "6 or more up",
  ]}
/>
<DataTable sortable size="short" {headers} {rows}>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "change"}
      <HeatCell scale="change" value={cell.value} edges={[1, 6]} />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
