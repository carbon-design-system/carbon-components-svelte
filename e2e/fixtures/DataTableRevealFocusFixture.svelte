<script lang="ts">
  import { DataTable, TextInput } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Cost center", width: "12rem" },
    { key: "region", value: "Region", width: "10rem" },
    { key: "actual", value: "Q3 actual", width: "10rem" },
    { key: "forecast", value: "Q4 forecast", width: "10rem" },
  ] as const;
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    name: `CC-${i}`,
    region: "eu-de",
    actual: "",
    forecast: "1,200",
  }));
</script>

<!-- The region shows 48px of the "Q3 actual" column. -->
{#each [false, true] as stickyHeader (stickyHeader)}
  <div data-testid={stickyHeader ? "sticky" : "plain"} style="max-width: 25rem">
    <DataTable sortable fixedLayout {stickyHeader} {headers} {rows}>
      <svelte:fragment slot="cell" let:cell let:row>
        {#if cell.key === "actual"}
          <TextInput hideLabel labelText="Actual {row.id}" />
        {:else}
          {cell.value}
        {/if}
      </svelte:fragment>
    </DataTable>
  </div>
{/each}
