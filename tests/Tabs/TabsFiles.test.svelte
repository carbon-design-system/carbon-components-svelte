<script lang="ts">
  import Tab from "carbon-components-svelte/Tabs/Tab.svelte";
  import Tabs from "carbon-components-svelte/Tabs/Tabs.svelte";
  import TabsVertical from "carbon-components-svelte/Tabs/TabsVertical.svelte";
  import type { ComponentProps } from "svelte";

  type File = {
    id: string;
    name: string;
    folder?: string;
    pinned?: boolean;
    unsaved?: boolean;
    disabled?: boolean;
    problems?: number;
    href?: string;
  };

  export let vertical = false;
  // The tabs of both read the same props.
  const TabList = (vertical ? TabsVertical : Tabs) as typeof Tabs;
  export let files: File[] = [
    { id: "ci", name: "ci.yml", pinned: true },
    {
      id: "check",
      name: "check.ts",
      folder: "src",
      unsaved: true,
      problems: 2,
    },
    { id: "check-test", name: "check.ts", folder: "tests" },
  ];
  export let tabsProps: Partial<ComponentProps<Tabs>> = {};
  export let onDismiss: (id: string) => void = () => {};
  export let selectedId: string | undefined = undefined;
</script>

<svelte:component
  this={TabList}
  {...tabsProps}
  bind:selectedId
  on:dismiss={({ detail }) => onDismiss(detail.id)}
>
  {#each files as file (file.id)}
    <Tab
      id={file.id}
      href={file.href}
      secondaryLabel={file.folder}
      pinned={file.pinned}
      unsaved={file.unsaved}
      disabled={file.disabled}
    >
      {file.name}
      <svelte:fragment slot="badge">
        {#if file.problems}{file.problems} problems{/if}
      </svelte:fragment>
    </Tab>
  {/each}
</svelte:component>
