<script>
  import { Tab, TabContent, Tabs } from "carbon-components-svelte";

  let selectedId = "pool";
  let files = [
    { id: "pgpool", name: "pgpool.go", pinned: true },
    { id: "pool", name: "pool.go", unsaved: true },
    { id: "consumer", name: "consumer.go" },
    { id: "batch", name: "batch.go" },
    { id: "main", name: "main.go" },
    { id: "commit", name: "commit.go" },
  ];

  function handleMove({ detail }) {
    files = detail.ids.map((id) => files.find((file) => file.id === id));
  }

  function handleDismiss({ detail }) {
    files = files.filter((file) => file.id !== detail.id);
  }
</script>

<Tabs
  type="container"
  aria-label="Open files"
  dismissible
  reorderable
  bind:selectedId
  on:move={handleMove}
  on:dismiss={handleDismiss}
>
  {#each files as file (file.id)}
    <Tab
      id={file.id}
      label={file.name}
      pinned={file.pinned}
      unsaved={file.unsaved}
    />
  {/each}
  <svelte:fragment slot="content">
    {#each files as file (file.id)}
      <TabContent>{file.name}</TabContent>
    {/each}
  </svelte:fragment>
</Tabs>
