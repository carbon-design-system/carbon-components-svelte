<script>
  import { Tab, TabContent, Tabs } from "carbon-components-svelte";

  const files = [
    { id: "pool", name: "pool.go", folder: "pgpool" },
    { id: "pool-test", name: "pool_test.go", folder: "pgpool" },
    { id: "dial", name: "dial.go", folder: "pgpool" },
    { id: "pool-writer", name: "pool.go", folder: "writer" },
    { id: "consumer", name: "consumer.go", folder: "writer" },
    { id: "store", name: "store.go", folder: "writer" },
    { id: "store-reader", name: "store.go", folder: "reader" },
    { id: "main", name: "main.go", folder: "cmd" },
    { id: "failover", name: "failover.md", folder: "runbooks" },
    { id: "ci", name: "ci.yml", folder: "workflows" },
  ];
</script>

<Tabs
  aria-label="Open files"
  overflow="list"
  secondaryLabelPosition="end"
  listProps={{ labelText: "All files", searchLabelText: "Find a file" }}
>
  {#each files as file (file.id)}
    <Tab id={file.id} label={file.name} secondaryLabel={file.folder} />
  {/each}
  <svelte:fragment slot="content">
    {#each files as file (file.id)}
      <TabContent>{file.folder}/{file.name}</TabContent>
    {/each}
  </svelte:fragment>
</Tabs>
