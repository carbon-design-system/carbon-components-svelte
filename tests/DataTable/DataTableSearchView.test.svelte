<script lang="ts">
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";

  export let value = "";
  export let page = 0;
  export let pageSize = 0;
  export let sortKey: "name" | null = null;
  export let groupBy: "owner" | undefined = undefined;
  export let ownerHidden = false;
  export let filterMode: "remove" | "hide" = "remove";
  export let shouldFilterRows: boolean | (() => boolean) = true;

  const rows = Array.from({ length: 12 }, (_, id) => ({
    id,
    name: `${id % 3 ? "Osprey" : "Kestrel"} ${id}`,
    owner: id < 2 ? "Priya" : "Jonas",
  }));
  let filteredRowIds: ReadonlyArray<number> = [];
</script>

<DataTable
  headers={[
    { key: "name", value: "Name" },
    { key: "owner", value: "Owner", columnHidden: ownerHidden },
  ]}
  {rows}
  {page}
  {pageSize}
  sortable={sortKey !== null}
  {sortKey}
  sortDirection={sortKey ? "ascending" : "none"}
  {groupBy}
  {filterMode}
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch
        persistent
        {value}
        {shouldFilterRows}
        bind:filteredRowIds
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
<output data-testid="matched">{filteredRowIds.join(",")}</output>
