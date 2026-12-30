<script>
  import { FileTree, Search, Stack } from "carbon-components-svelte";

  const allPaths = [
    "go.mod",
    "platform/pgpool/pgpool.go",
    "services/access-log/internal/access/store.go",
    "services/fees/internal/fee/store.go",
    "services/fees/main.go",
    "services/ledger/internal/writer/main.go",
    "services/ledger/internal/writer/store.go",
  ];

  let query = "store";

  const nameOf = (path) => path.slice(path.lastIndexOf("/") + 1);
  /** `a/b/c.go` is in `a` and `a/b`. */
  const foldersOf = (path) =>
    path
      .split("/")
      .slice(0, -1)
      .map((_, index, names) => names.slice(0, index + 1).join("/"));

  $: found = allPaths.filter((path) =>
    nameOf(path).toLowerCase().includes(query.trim().toLowerCase()),
  );
  $: expandedIds = query.trim() ? found.flatMap(foldersOf) : [];
</script>

<Stack gap={3}>
  <Search
    size="sm"
    labelText="Filter files"
    placeholder="Filter files"
    bind:value={query}
  />
  {#if found.length > 0}
    <FileTree
      hideLabel
      labelText="Files"
      paths={found}
      searchText={query}
      {expandedIds}
    />
  {:else}
    <p>No files with "{query}" in their name</p>
  {/if}
</Stack>
