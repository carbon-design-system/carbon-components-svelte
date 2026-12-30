<script lang="ts">
  import {
    ChangeCount,
    DataTable,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListRow,
    TreeView,
  } from "carbon-components-svelte";

  if (new URLSearchParams(location.search).has("rtl")) {
    document.documentElement.dir = "rtl";
  }

  const states = [
    { label: "Added, removed", added: 3, removed: 2 },
    { label: "Only added", added: 31 },
    { label: "Only removed", removed: 18 },
    { label: "Many", added: 1204, removed: 318 },
    { label: "No lines", word: "Renamed" },
  ];
  const files = [
    { name: "pgpool.go", added: 31 },
    { name: "pgpool_test.go", added: 24 },
    { name: "store.go", added: 2, removed: 2 },
    { name: "V43__batch_cleanup.sql", removed: 18 },
    { name: "go.sum", added: 1204, removed: 318 },
    { name: "logo.png", word: "Binary" },
  ];
</script>

<div class="lists">
  <StructuredList condensed flush aria-label="States">
    <StructuredListBody>
      {#each states as { label, added, removed, word } (label)}
        <StructuredListRow>
          <StructuredListCell>{label}</StructuredListCell>
          <StructuredListCell>
            <ChangeCount {added} {removed}>{word}</ChangeCount>
          </StructuredListCell>
        </StructuredListRow>
      {/each}
    </StructuredListBody>
  </StructuredList>
  <StructuredList condensed flush aria-label="Files">
    <StructuredListBody>
      {#each files as { name, added, removed, word } (name)}
        <StructuredListRow>
          <StructuredListCell>{name}</StructuredListCell>
          <StructuredListCell style="text-align: end">
            <ChangeCount alignColumns {added} {removed}>{word}</ChangeCount>
          </StructuredListCell>
        </StructuredListRow>
      {/each}
    </StructuredListBody>
  </StructuredList>
  <DataTable
    size="short"
    selectable
    selectedRowIds={["a"]}
    headers={[
      { key: "name", value: "Commit" },
      { key: "lines", value: "Lines" },
    ]}
    rows={[
      { id: "a", name: "Dial in a batch", lines: { added: 57, removed: 2 } },
      { id: "b", name: "Update go.sum", lines: { added: 1204, removed: 318 } },
    ]}
  >
    <svelte:fragment slot="cell" let:cell>
      {#if cell.key === "lines"}
        <ChangeCount {...cell.value} />
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
  <TreeView
    hideLabel
    labelText="Changed files"
    nodes={[
      { id: "pool", text: "pgpool.go" },
      { id: "sum", text: "go.sum" },
    ]}
    selectedIds={["pool"]}
  >
    <svelte:fragment slot="badgeChildren" let:node>
      <ChangeCount added={node.id === "pool" ? 31 : 1204} removed={18} />
    </svelte:fragment>
  </TreeView>
</div>

<style>
  .lists {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  }
</style>
