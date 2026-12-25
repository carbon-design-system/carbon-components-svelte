<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import TableFilters from "carbon-components-svelte/DataTable/TableFilters.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import type { ComponentProps } from "svelte";

  export let locale: string | undefined = "en-US";
  export let headers: NonNullable<ComponentProps<DataTable>["headers"]> = [];
  export let rows: NonNullable<ComponentProps<DataTable>["rows"]> = [];
  export let groupBy: ComponentProps<DataTable>["groupBy"] = undefined;
  export let filters: ComponentProps<DataTable>["filters"] = undefined;
</script>

<DataTable sortable {locale} {headers} {rows} {groupBy} {filters}>
  <Toolbar><TableFilters /></Toolbar>
</DataTable>
