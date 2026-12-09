<svelte:options runes />

<script lang="ts">
  import Tab from "carbon-components-svelte/Tabs/Tab.svelte";
  import Tabs from "carbon-components-svelte/Tabs/Tabs.svelte";

  let { awaitLabel = true }: { awaitLabel?: boolean } = $props();

  const name = (id: string) => Promise.resolve(id);

  const ids = $state(["f0"]);
  let selectedId = $state("f0");
  let n = 0;
</script>

<button
  type="button"
  onclick={() => {
    const id = `f${++n}`;
    ids.push(id);
    selectedId = id;
  }}>Add</button
>
<Tabs bind:selectedId>
  <!-- Branch outside the `each`: an `if` around the `Tab` hides the bug. -->
  {#if awaitLabel}
    {#each ids as id (id)}
      <Tab {id} label={await name(id)} />
    {/each}
  {:else}
    {#each ids as id (id)}
      <Tab {id} label={id} />
    {/each}
  {/if}
</Tabs>
