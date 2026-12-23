<script>
  import { DataTable } from "carbon-components-svelte";
  import { HeatCell, HeatLegend } from "carbon-components-svelte/viz";

  const headers = [
    { key: "site", value: "Data center" },
    {
      key: "storage",
      value: "Storage",
      columnAlign: /** @type {const} */ ("end"),
    },
    {
      key: "memory",
      value: "Memory",
      columnAlign: /** @type {const} */ ("end"),
    },
    { key: "power", value: "Power", columnAlign: /** @type {const} */ ("end") },
  ];

  const rows = [
    { id: "a", site: "Poughkeepsie", storage: 80, memory: 91, power: 64 },
    { id: "b", site: "Rochester", storage: 67, memory: 58, power: 52 },
    { id: "c", site: "Dallas", storage: 94, memory: 97, power: 88 },
    { id: "d", site: "Toronto", storage: 50, memory: 61, power: 47 },
  ];
</script>

<HeatLegend
  scale="warning"
  labelText="Capacity used"
  steps={["90% and over"]}
/>
<DataTable sortable size="short" {headers} {rows}>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "site"}
      {cell.value}
    {:else}
      <HeatCell scale="warning" value={cell.value} edges={[90]}>
        {cell.value}%
      </HeatCell>
    {/if}
  </svelte:fragment>
</DataTable>
