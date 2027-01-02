<script lang="ts">
  import TableColumnFilter from "carbon-components-svelte/DataTable/TableColumnFilter.svelte";
  import { setContext } from "svelte";
  import { readable, writable } from "svelte/store";

  // The menu opens the form, so stand in for one that has.
  setContext("carbon:TableColumnMenu", {
    header: readable({ key: "owner", value: "Owner", filter: "list" }),
    filterOpen: writable(true),
    closeFilter: () => {},
  });
</script>

<TableColumnFilter {...$$restProps} options={[{ value: "Ada", count: 1234 }]} />
