<script lang="ts">
  import ListBoxMenuItem from "carbon-components-svelte/ListBox/ListBoxMenuItem.svelte";

  export let slotContent = "";
  export let onclick: ((event: MouseEvent) => void) | undefined = undefined;
  export let onmouseenter: ((event: MouseEvent) => void) | undefined =
    undefined;
  export let onmouseleave: ((event: MouseEvent) => void) | undefined =
    undefined;
</script>

<ListBoxMenuItem
  on:click={(e) => onclick?.(e)}
  on:mouseenter={(e) => onmouseenter?.(e)}
  on:mouseleave={(e) => onmouseleave?.(e)}
  {...$$restProps}
>
  {#if slotContent}
    {slotContent}
  {/if}
</ListBoxMenuItem>
