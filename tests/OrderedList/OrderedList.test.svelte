<script lang="ts">
  import ListItem from "carbon-components-svelte/ListItem/ListItem.svelte";
  import OrderedList from "carbon-components-svelte/OrderedList/OrderedList.svelte";
  import type { ComponentType } from "svelte";

  export let component: ComponentType = OrderedList;
  export let nested = false;
  export let native = false;
  export let items: string[] = ["Item 1", "Item 2", "Item 3"];
  export let nestedItems: string[] = [];
  export let onclick: ((event: MouseEvent) => void) | undefined = undefined;
  export let onmouseover: ((event: MouseEvent) => void) | undefined = undefined;
  export let onmouseenter: ((event: MouseEvent) => void) | undefined =
    undefined;
  export let onmouseleave: ((event: MouseEvent) => void) | undefined =
    undefined;
</script>

<svelte:component
  this={component}
  {nested}
  {native}
  on:click={(e) => onclick?.(e)}
  on:mouseover={(e) => onmouseover?.(e)}
  on:mouseenter={(e) => onmouseenter?.(e)}
  on:mouseleave={(e) => onmouseleave?.(e)}
>
  {#each items as item}
    <ListItem>
      {item}
      {#if nested && nestedItems.length > 0}
        <svelte:component this={component} nested>
          {#each nestedItems as nestedItem}
            <ListItem>{nestedItem}</ListItem>
          {/each}
        </svelte:component>
      {/if}
    </ListItem>
  {/each}
</svelte:component>
