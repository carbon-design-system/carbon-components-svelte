<script lang="ts">
  import { Tab, TabContent, Tabs } from "carbon-components-svelte";

  type File = {
    id: string;
    name: string;
    pinned?: boolean;
    unsaved?: boolean;
    disabled?: boolean;
    href?: string;
  };

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";
  const type = params.get("type") === "default" ? "default" : "container";

  const first: File[] = [
    { id: "pgpool", name: "pgpool.go", pinned: true },
    { id: "schema", name: "schema.sql", pinned: true },
    { id: "pool", name: "pool.go", unsaved: true },
    { id: "consumer", name: "consumer.go" },
    { id: "batch", name: "batch.go", disabled: params.has("disabled") },
    { id: "main", name: "main.go" },
    {
      id: "commit",
      name: "commit.go",
      href: params.has("link") ? "/commit" : undefined,
    },
  ];
  const more = Array.from({ length: 12 }, (_, index) => ({
    id: `part-${index}`,
    name: `part_${index}.go`,
  }));

  let files: File[] = params.has("many") ? [...first, ...more] : first;
  let selectedId = "pool";
  let moves = 0;

  function handleMove({ detail }: CustomEvent<{ ids: string[] }>) {
    moves += 1;
    files = detail.ids.flatMap((id) => files.filter((file) => file.id === id));
  }
</script>

<Tabs
  {type}
  dismissible={!params.has("fixed")}
  reorderable
  overflow={params.has("list") ? "list" : "scroll"}
  aria-label="Open files"
  bind:selectedId
  on:move={handleMove}
  on:dismiss={({ detail }) => {
    files = files.filter((file) => file.id !== detail.id);
  }}
>
  {#each files as file (file.id)}
    <Tab
      id={file.id}
      label={file.name}
      pinned={file.pinned}
      unsaved={file.unsaved}
      disabled={file.disabled}
      href={file.href}
    />
  {/each}
  <svelte:fragment slot="content">
    {#each files as file (file.id)}
      <TabContent>Content of {file.name}</TabContent>
    {/each}
  </svelte:fragment>
</Tabs>
<p>Moves: {moves}</p>

<style>
  p {
    margin: 1rem;
  }
</style>
