<script>
  import { Stack, TileGrid } from "carbon-components-svelte";
  import Archive from "carbon-icons-svelte/lib/Archive.svelte";
  import Calendar from "carbon-icons-svelte/lib/Calendar.svelte";
  import Cloud from "carbon-icons-svelte/lib/Cloud.svelte";
  import Document from "carbon-icons-svelte/lib/Document.svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";
  import Folder from "carbon-icons-svelte/lib/Folder.svelte";

  const icons = [
    { id: "Archive", component: Archive },
    { id: "Calendar", component: Calendar },
    { id: "Cloud", component: Cloud },
    { id: "Document", component: Document },
    { id: "Download", component: Download },
    { id: "Folder", component: Folder },
  ];

  let currentId = "Cloud";

  $: current = icons.find(({ id }) => id === currentId);
</script>

<Stack gap={5}>
  <TileGrid
    items={icons}
    labelText="Icons"
    {currentId}
    on:click:tile={({ detail }) => (currentId = detail.id)}
    let:item
  >
    <svelte:component this={item.component} size={24} />
  </TileGrid>
  <Stack orientation="horizontal" gap={3}>
    {#each [16, 20, 24, 32] as size (size)}
      <svelte:component this={current?.component} {size} />
    {/each}
  </Stack>
</Stack>
