<svelte:options accessors />

<script lang="ts">
  import ListBoxMenu from "carbon-components-svelte/ListBox/ListBoxMenu.svelte";
  import type { ComponentProps } from "svelte";

  export let ref: ComponentProps<ListBoxMenu>["ref"] = null;
  export let slotContent = "";
  export let onscroll: ((event: Event) => void) | undefined = undefined;
  export let anchor: ComponentProps<ListBoxMenu>["anchor"] = null;
</script>

<div data-testid="anchor" bind:this={anchor}>Anchor</div>

<ListBoxMenu
  bind:ref
  {anchor}
  on:scroll={(e) => onscroll?.(e)}
  {...$$restProps}
>
  {#if slotContent}
    {slotContent}
  {/if}
</ListBoxMenu>
