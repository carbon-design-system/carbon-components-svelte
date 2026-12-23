<script>
  import { DataTable } from "carbon-components-svelte";
  import { HeatCell, HeatLegend } from "carbon-components-svelte/viz";

  const edges = [50, 65, 80, 90];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

  const headers = [
    { key: "site", value: "Data center" },
    ...months.map((month) => ({
      key: month,
      value: month,
      columnAlign: /** @type {const} */ ("end"),
    })),
  ];

  const rows = [
    {
      id: "a",
      site: "Poughkeepsie",
      Jan: 79,
      Feb: 83,
      Mar: 86,
      Apr: 85,
      May: 82,
      Jun: 80,
    },
    {
      id: "b",
      site: "Rochester",
      Jan: 72,
      Feb: 70,
      Mar: 66,
      Apr: 64,
      May: 64,
      Jun: 67,
    },
    {
      id: "c",
      site: "Dallas",
      Jan: 86,
      Feb: 91,
      Mar: 95,
      Apr: 96,
      May: 94,
      Jun: 91,
    },
    {
      id: "d",
      site: "Toronto",
      Jan: 52,
      Feb: 53,
      Mar: 51,
      Apr: 48,
      May: 48,
      Jun: 50,
    },
    {
      id: "e",
      site: "Madrid",
      Jan: null,
      Feb: 43,
      Mar: 44,
      Apr: 42,
      May: 41,
      Jun: 42,
    },
    {
      id: "f",
      site: "Tokyo",
      Jan: 81,
      Feb: 78,
      Mar: 76,
      Apr: 76,
      May: 79,
      Jun: 84,
    },
  ];
</script>

<HeatLegend
  labelText="Capacity used"
  steps={["Under 50%", "50 to 64%", "65 to 79%", "80 to 89%", "90% and over"]}
/>
<DataTable sortable size="short" {headers} {rows}>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "site"}
      {cell.value}
    {:else}
      <HeatCell value={cell.value} {edges}>{cell.value}%</HeatCell>
    {/if}
  </svelte:fragment>
</DataTable>
