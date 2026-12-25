<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";
  import type { ComponentProps } from "svelte";

  export let value: number | string | null = 8080;
  export let filterMode: "remove" | "hide" = "remove";
  export let shouldFilterRows: ComponentProps<ToolbarSearch>["shouldFilterRows"] = true;
  export let rows = [
    { id: 1, port: 8080 },
    { id: 2, port: 443 },
    { id: 3, port: 0 },
  ];
  $: searchValue = value as number;
  let filteredRowIds: ReadonlyArray<number | string> = [];
</script>

<DataTable {filterMode} {rows} headers={[{ key: "port", value: "Port" }]}>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch
        persistent
        value={searchValue}
        {shouldFilterRows}
        bind:filteredRowIds
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
<output data-testid="matched">{filteredRowIds.join(",")}</output>
