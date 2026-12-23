<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";

  export let rows: { id: string; name: string }[] = [];
  export let loading = false;
</script>

<DataTable headers={[{ key: "name", value: "Name" }]} {rows} {loading}>
  <svelte:fragment slot="loading">Getting servers</svelte:fragment>
</DataTable>
