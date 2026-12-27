<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DataTable, Stack } from "carbon-components-svelte";
  import { UnitChart } from "carbon-components-svelte/viz";

  const view = new URLSearchParams(location.search).get("view");
  const headers = [
    { key: "repair", value: "Repair" },
    { key: "usual", value: "Chart" },
    { key: "count", value: "Payments" },
  ] as const;
  const rows = [
    {
      id: "address",
      repair: "Address in its fields",
      count: 1216,
      usual: 1180,
    },
    { id: "added", repair: "BIC added", count: 402, usual: 390 },
    { id: "replaced", repair: "BIC replaced", count: 311, usual: 4 },
    { id: "name", repair: "Name shortened", count: 47, usual: 52 },
  ];
  const states = [
    { name: "As many as usual", value: 28, usual: 28 },
    { name: "More", value: 40, usual: 28 },
    { name: "Fewer", value: 9, usual: 28 },
    { name: "None", value: 0, usual: 28 },
    { name: "Some not done yet", value: 40, hollow: 12 },
    { name: "All undone", value: 40, usual: 28, hollow: true },
    { name: "Small", value: 40, usual: 28, size: "sm" as const },
    { name: "Large", value: 40, usual: 28, size: "lg" as const },
  ];
</script>

{#if view === "table"}
  <DataTable {headers} {rows}>
    <svelte:fragment slot="cell" let:cell let:row>
      {#if cell.key === "usual"}
        <UnitChart
          value={row.count}
          usual={row.usual}
          columns={64}
          size="sm"
          data-testid={row.id}
        />
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
{:else}
  <Stack gap={5}>
    {#each states as { name, ...state } (name)}
      <Stack gap={2}>
        <span>{name}</span>
        <UnitChart {...state} columns={14} label={name} />
      </Stack>
    {/each}
    <UnitChart
      value={297}
      hollow={241}
      grouped
      label="New cards"
      data-testid="fill"
    />
  </Stack>
{/if}
