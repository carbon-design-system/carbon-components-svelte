<script>
  import { Button, Tab, TabContent, Tabs } from "carbon-components-svelte";

  let files = [
    { id: "ci", name: "ci.yml", folder: "workflows", pinned: true },
    { id: "pool", name: "pool.go", folder: "pgpool" },
    { id: "pool-test", name: "pool_test.go", folder: "pgpool", unsaved: true },
    { id: "dial", name: "dial.go", folder: "pgpool" },
    { id: "pool-writer", name: "pool.go", folder: "writer" },
    { id: "consumer", name: "consumer.go", folder: "writer" },
    { id: "store", name: "store.go", folder: "writer" },
    { id: "store-reader", name: "store.go", folder: "reader" },
    { id: "main", name: "main.go", folder: "cmd" },
    { id: "failover", name: "failover.md", folder: "runbooks" },
  ];
  let selectedId = "pool";

  $: kept = files.filter(
    ({ id, pinned, unsaved }) => id === selectedId || pinned || unsaved,
  );
  $: others = files.length - kept.length;
</script>

<Tabs
  aria-label="Open files"
  dismissible
  overflow="list"
  secondaryLabelPosition="end"
  listProps={{ labelText: "All files", searchLabelText: "Find a file" }}
  bind:selectedId
  on:dismiss={({ detail }) => {
    files = files.filter(({ id }) => id !== detail.id);
  }}
>
  {#each files as file (file.id)}
    <Tab
      id={file.id}
      label={file.name}
      secondaryLabel={file.folder}
      pinned={file.pinned}
      unsaved={file.unsaved}
    />
  {/each}
  <svelte:fragment slot="listFooter" let:close>
    <Button
      kind="ghost"
      size="small"
      disabled={others === 0}
      on:click={() => {
        files = kept;
        close();
      }}
    >
      Close {others}
      {others === 1 ? "other" : "others"}
    </Button>
  </svelte:fragment>
  <svelte:fragment slot="content">
    {#each files as file (file.id)}
      <TabContent>{file.folder}/{file.name}</TabContent>
    {/each}
  </svelte:fragment>
</Tabs>
