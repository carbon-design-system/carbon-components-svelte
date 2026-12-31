<script lang="ts">
  import ActionBar from "carbon-components-svelte/ActionBar/ActionBar.svelte";
  import ActionBarItem from "carbon-components-svelte/ActionBar/ActionBarItem.svelte";
  import Search from "carbon-components-svelte/Search/Search.svelte";
  import SearchMatches from "carbon-components-svelte/SearchMatches/SearchMatches.svelte";
  import type { ComponentProps } from "svelte";

  export let count: ComponentProps<SearchMatches>["count"] = undefined;
  export let position = 0;
  export let bar = false;
  export let hasField = true;
  export let onstep: (direction: string) => void = () => {};
  export let onsubmit: () => void = () => {};

  let field: null | HTMLInputElement = null;
</script>

<form on:submit|preventDefault={onsubmit}>
  {#if bar}
    <ActionBar labelText="Log">
      <ActionBarItem
        ><Search bind:ref={field} labelText="Search" /></ActionBarItem
      >
      <SearchMatches {field} {count} {position} />
    </ActionBar>
  {:else}
    <Search bind:ref={field} labelText="Search" />
    <SearchMatches
      field={hasField ? field : null}
      {count}
      {position}
      on:previous={() => onstep("previous")}
      on:next={() => onstep("next")}
    />
  {/if}
  <button type="submit">Submit</button>
</form>
