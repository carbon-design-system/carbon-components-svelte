<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import type { ComponentProps } from "svelte";

  export let headers: ComponentProps<DataTable>["headers"];
  export let rows: ComponentProps<DataTable>["rows"];
  export let virtualize: ComponentProps<DataTable>["virtualize"] = undefined;
  export let onCell: (event: CustomEvent) => void;
  export let onRow: (event: CustomEvent) => void;
</script>

<DataTable
  {headers}
  {rows}
  {virtualize}
  rowHeader="supplier"
  cellClass={({ cell, rowIndex }) => `${cell.key}-${rowIndex}`}
  on:click:cell={onCell}
  on:click:row={onRow}
/>
