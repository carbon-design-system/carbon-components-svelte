<script lang="ts">
  import SearchMenu from "carbon-components-svelte/SearchMenu/SearchMenu.svelte";
  import SearchMenuGroup from "carbon-components-svelte/SearchMenu/SearchMenuGroup.svelte";
  import SearchMenuItem from "carbon-components-svelte/SearchMenu/SearchMenuItem.svelte";
  import { onMount } from "svelte";

  let ref: HTMLInputElement | null = null;

  // The menu opens on focus, so focus the input to render the group.
  onMount(() => ref?.focus());
</script>

<SearchMenu labelText="Search" bind:ref>
  <SearchMenuGroup label="Recent" {...$$restProps}>
    <SearchMenuItem text="One" />
  </SearchMenuGroup>
</SearchMenu>
