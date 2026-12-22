<script lang="ts">
  import { DataTableSkeleton } from "carbon-components-svelte";
</script>

<div style="max-width: 342px">
  <DataTableSkeleton
    showHeader={false}
    showToolbar={false}
    headers={["Name", "Type", "Region", "Status", "Owner", "Cost this month"]}
    rows={4}
  />
</div>
