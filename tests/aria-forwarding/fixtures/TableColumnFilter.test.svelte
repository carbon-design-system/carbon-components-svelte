<script lang="ts">
  import TableColumnFilter from "carbon-components-svelte/DataTable/TableColumnFilter.svelte";
  import { setContext } from "svelte";
  import { readable, writable } from "svelte/store";

  // The menu opens the form, so stand in for one that has.
  setContext("carbon:TableColumnMenu", {
    header: readable({ key: "owner", value: "Owner", filter: "text" }),
    filterOpen: writable(true),
    closeFilter: () => {},
  });
</script>

<div><TableColumnFilter {...$$restProps} /></div>
