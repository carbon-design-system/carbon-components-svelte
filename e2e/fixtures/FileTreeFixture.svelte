<script lang="ts">
  import { ContextMenuOption, FileTree } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const large = params.has("large");
  const manyFolders = ["services"];
  const manyFiles = ["fees", "ledger", "payments"].flatMap((service) => {
    manyFolders.push(`services/${service}`);
    return ["reader", "writer"].flatMap((part) => {
      const folder = `services/${service}/${part}`;
      manyFolders.push(folder);
      return Array.from(
        { length: 50 },
        (_, i) => `${folder}/batch_${i + 10}.go`,
      );
    });
  });

  const PGPOOL = "platform/pgpool/pgpool.go";
  const paths = [
    "db/migration/V41__returned_at.sql",
    "db/migration/V42__batch.sql",
    "db/migration/V43__batch_cleanup.sql",
    "deploy/ledger.yaml",
    "docs/runbooks/failover.md",
    "platform/certs/ca.pem",
    "platform/pgpool/dial_linux.go",
    PGPOOL,
    "platform/pgpool/pgpool_test.go",
    "services/ledger-writer/internal/writer/main.go",
    "services/ledger-writer/internal/writer/store.go",
    "services/sanctions-screen/internal/screen/store.go",
    "services/sanctions-screen/main.go",
    "Makefile",
    "README.md",
    "go.mod",
  ];
  const changes = {
    "db/migration/V43__batch_cleanup.sql": "deleted",
    "platform/pgpool/dial_linux.go": "added",
    [PGPOOL]: "added",
    "platform/pgpool/pgpool_test.go": "added",
    "services/ledger-writer/internal/writer/main.go": "modified",
    "services/ledger-writer/internal/writer/store.go": "modified",
    "services/sanctions-screen/internal/screen/store.go": "conflict",
    "go.mod": "modified",
  } as const;
  const open = [
    "db/migration",
    "platform",
    "platform/pgpool",
    "services",
    "services/sanctions-screen",
    "services/sanctions-screen/internal/screen",
  ];
</script>

{#if large}
  <FileTree
    labelText="Files"
    paths={manyFiles}
    expandedIds={manyFolders}
    virtualize
    stickyParents
    variant={params.has("ghost") ? "ghost" : undefined}
  />
{/if}

<div class="trees" hidden={large}>
  <div data-testid="file-tree">
    <FileTree
      labelText="Changed files"
      {paths}
      {changes}
      problems={{
        [PGPOOL]: 2,
        "go.mod": 14,
        "services/ledger-writer/internal/writer/main.go": 1,
        "services/ledger-writer/internal/writer/store.go": 2,
      }}
      activeId={PGPOOL}
      expandedIds={open}
    />
  </div>
  <div data-testid="file-tree-search">
    <FileTree
      labelText="Found files"
      {paths}
      problems={{ [PGPOOL]: 2 }}
      {changes}
      searchText="store"
    >
      <svelte:fragment slot="menu" let:node>
        <ContextMenuOption labelText="Copy {node.id}" />
      </svelte:fragment>
    </FileTree>
  </div>
</div>

<style>
  .trees:not([hidden]) {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  }
</style>
