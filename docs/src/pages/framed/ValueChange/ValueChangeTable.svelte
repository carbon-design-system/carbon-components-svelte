<script>
  import { DataTable, Text } from "carbon-components-svelte";

  const headers = [
    { key: "setting", value: "Setting" },
    { key: "now", value: "Now" },
    { key: "after", value: "After" },
  ];
  const rows = [
    { id: "memory", setting: "Memory", now: "8 GiB", after: "12 GiB" },
    { id: "cpu", setting: "CPU", now: "4 cores", after: "4 cores" },
    { id: "start", setting: "Start", now: "02:00", after: "04:00" },
    { id: "retries", setting: "Retries", now: "1", after: "3" },
  ];
</script>

<DataTable size="short" {headers} {rows}>
  <svelte:fragment slot="cell" let:row let:cell>
    {@const isChanged = row.now !== row.after}
    {#if cell.key === "now" && isChanged}
      <Text tag="span" type="inherit" color="secondary">{row.now}</Text>
    {:else if cell.key === "after" && isChanged}
      <Text tag="span" type="inherit" weight="semibold">{row.after}</Text>
    {:else if cell.key === "after"}
      <Text tag="span" type="inherit" color="secondary">No change</Text>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
