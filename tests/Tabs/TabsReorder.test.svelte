<script lang="ts">
  import Tab from "carbon-components-svelte/Tabs/Tab.svelte";
  import Tabs from "carbon-components-svelte/Tabs/Tabs.svelte";
  import type { ComponentProps } from "svelte";

  type File = {
    id: string;
    pinned?: boolean;
    disabled?: boolean;
    href?: string;
  };

  export let files: File[] = [
    { id: "a", pinned: true },
    { id: "b", pinned: true },
    { id: "c" },
    { id: "d" },
    { id: "e" },
  ];
  export let tabsProps: Partial<ComponentProps<Tabs>> = {};
  export let onMove: (detail: {
    id: string;
    index: number;
    ids: string[];
  }) => void = () => {};
  /** Set to `true` for a page that saves the order first. */
  export let isSlow = false;
  export let selectedId = "c";

  export function reorder(ids: string[]) {
    files = ids.flatMap((id) => files.filter((file) => file.id === id));
  }
</script>

<Tabs
  reorderable
  {...tabsProps}
  bind:selectedId
  on:move={({ detail }) => {
    onMove(detail);
    if (!isSlow) reorder(detail.ids);
  }}
>
  {#each files as file (file.id)}
    <Tab {...file} label="{file.id}.go" />
  {/each}
</Tabs>
<button type="button">Elsewhere</button>
