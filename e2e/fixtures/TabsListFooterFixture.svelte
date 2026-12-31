<script lang="ts">
  import { Button, Tab, TabContent, Tabs } from "carbon-components-svelte";

  type File = {
    id: string;
    name: string;
    folder: string;
    pinned?: boolean;
    unsaved?: boolean;
  };

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";
  const folders = ["pgpool", "writer", "reader", "cmd", "runbooks"];
  const names = ["pool.go", "store.go", "dial.go", "consumer.go", "main.go"];

  let files: File[] = [
    { id: "ci", name: "ci.yml", folder: "workflows", pinned: true },
    { id: "pool-test", name: "pool_test.go", folder: "pgpool", unsaved: true },
    ...Array.from(
      { length: Number(params.get("others") ?? 20) + 1 },
      (_, i) => ({
        id: `file-${i}`,
        name: names[i % 5],
        folder: folders[Math.floor(i / 5)],
      }),
    ),
  ];
  let selectedId = "file-0";

  $: kept = files.filter(
    ({ id, pinned, unsaved }) => id === selectedId || pinned || unsaved,
  );
  $: others = files.length - kept.length;
</script>

<div class="page">
  <Tabs
    type="container"
    size="sm"
    dismissible
    overflow="list"
    secondaryLabelPosition="end"
    aria-label="Open files"
    listProps={{ portalMenu: params.has("portal") }}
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
        Close {others} others
      </Button>
    </svelte:fragment>
    <svelte:fragment slot="content">
      {#each files as file (file.id)}
        <TabContent>Content of {file.folder}/{file.name}</TabContent>
      {/each}
    </svelte:fragment>
  </Tabs>
</div>

<style>
  .page {
    min-block-size: 26rem;
  }
</style>
