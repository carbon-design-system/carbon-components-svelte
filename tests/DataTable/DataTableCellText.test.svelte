<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  export let props: ComponentProps<DataTable> = {};
</script>

<DataTable data-testid="plain" {...props} />
<DataTable data-testid="slotted" {...props}>
  <svelte:fragment slot="cell" let:text>{text}</svelte:fragment>
</DataTable>
