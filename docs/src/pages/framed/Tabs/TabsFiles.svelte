<script>
  import { Tab, TabContent, Tabs, Tag } from "carbon-components-svelte";

  let selectedId = "pool";
  let files = [
    { id: "ci", name: "ci.yml", pinned: true },
    { id: "pool", name: "pool.go", folder: "pgpool", unsaved: true },
    { id: "pool-writer", name: "pool.go", folder: "writer", problems: 2 },
    { id: "readme", name: "README.md", look: "preview" },
    { id: "dial", name: "dial.go", look: "deleted" },
  ];

  function handleDismiss({ detail }) {
    files = files.filter((file) => file.id !== detail.id);
  }
</script>

<Tabs
  type="container"
  aria-label="Open files"
  dismissible
  overflow="list"
  secondaryLabelPosition="end"
  bind:selectedId
  on:dismiss={handleDismiss}
>
  {#each files as file (file.id)}
    <Tab
      id={file.id}
      label={file.name}
      secondaryLabel={file.folder}
      pinned={file.pinned}
      unsaved={file.unsaved}
    >
      <span class={file.look}>{file.name}</span>
      <svelte:fragment slot="badge">
        {#if file.problems}
          <Tag type="red" size="sm" count aria-label="{file.problems} problems">
            {file.problems}
          </Tag>
        {/if}
      </svelte:fragment>
    </Tab>
  {/each}
  <svelte:fragment slot="content">
    {#each files as file (file.id)}
      <TabContent>{file.name}</TabContent>
    {/each}
  </svelte:fragment>
</Tabs>

<style>
  .preview {
    text-decoration: underline dashed;
    text-underline-offset: 0.25rem;
  }

  .deleted {
    text-decoration: line-through;
  }
</style>
