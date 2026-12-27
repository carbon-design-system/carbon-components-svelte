<svelte:options accessors />

<script lang="ts">
  import OverflowMenu from "carbon-components-svelte/OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "carbon-components-svelte/OverflowMenu/OverflowMenuItem.svelte";

  export let count = 10;
</script>

<!-- Items mount only while the menu is open, so it starts open. -->
<OverflowMenu open>
  {#each { length: count } as _, i}
    <OverflowMenuItem text={`Item ${i}`} />
  {/each}
</OverflowMenu>
