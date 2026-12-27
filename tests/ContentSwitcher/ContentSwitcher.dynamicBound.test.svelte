<script lang="ts">
  import ContentSwitcher from "carbon-components-svelte/ContentSwitcher/ContentSwitcher.svelte";
  import Switch from "carbon-components-svelte/ContentSwitcher/Switch.svelte";

  export let onChange: (detail: number) => void = () => {};
  export let showFirst = true;
  export let show = true;
  export let selectedIndex = 0;
  export let showLast = true;
</script>

<ContentSwitcher bind:selectedIndex on:change={(e) => onChange(e.detail)}>
  {#if showFirst}
    <Switch text="First" />
  {/if}
  {#if show}
    <Switch text="Middle" />
  {/if}
  {#if showLast}
    <Switch text="Last" />
  {/if}
</ContentSwitcher>

<div data-testid="selected-index">{selectedIndex}</div>
