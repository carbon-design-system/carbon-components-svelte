<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableFilters from "carbon-components-svelte/DataTable/TableFilters.svelte";
</script>

<DataTable
  headers={[{ key: "status", value: "Status" }]}
  rows={[{ id: 1, status: "Draft" }]}
  filters={[{ key: "status", op: "eq", values: ["Draft"] }]}
>
  <TableFilters {...$$restProps} />
</DataTable>
