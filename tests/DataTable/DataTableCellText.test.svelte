<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  export let table: ComponentProps<DataTable> = {};
</script>

<DataTable data-testid="plain" {...table} />
<DataTable data-testid="slotted" {...table}>
  <svelte:fragment slot="cell" let:text>{text}</svelte:fragment>
  <svelte:fragment slot="groupCell" let:text>{text}</svelte:fragment>
</DataTable>
