<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableFilters from "carbon-components-svelte/DataTable/TableFilters.svelte";
</script>

<DataTable
  pageSize={2}
  page={1}
  headers={[{ key: "name", value: "Name" }]}
  rows={Array.from({ length: 1204 }, (_, id) => ({ id, name: `Row ${id}` }))}
>
  <TableFilters persistent />
</DataTable>
