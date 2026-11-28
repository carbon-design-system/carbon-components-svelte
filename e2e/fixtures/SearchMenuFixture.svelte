<script lang="ts">
  import {
    Link,
    SearchMenu,
    SearchMenuGroup,
    SearchMenuItem,
  } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import Time from "carbon-icons-svelte/lib/Time.svelte";

  const params = new URLSearchParams(location.search);
  // `?action` gives the recent searches group a header action.
  const withAction = params.has("action");
  // The menu renders in a portal, so the direction goes on the page.
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  let value = "";
  let lastSelect = "";
  let lastSubmit = "";

  const results = [
    "Databases for TestSQL",
    "AT&T IoT Data Plans",
    "Data Store for Memcache",
    "HazardHub Property Risk Data API",
  ];
</script>

<!-- Sits above the menu so an outside click never lands on a result. -->
<button type="button" data-testid="outside-target">Outside target</button>

<SearchMenu
  bind:value
  data-testid="search-input"
  labelText="Search"
  placeholder="Search..."
  on:select={(e) => (lastSelect = e.detail.value)}
  on:submit={(e) => (lastSubmit = e.detail.value)}
>
  <SearchMenuGroup label="Recent searches" filter={false}>
    <svelte:fragment slot="action">
      {#if withAction}<Link href="#clear">Clear</Link>{/if}
    </svelte:fragment>
    <SearchMenuItem text="recent vpc" icon={Time} />
  </SearchMenuGroup>

  <SearchMenuGroup label="Results">
    {#each results as text (text)}
      <SearchMenuItem {text} />
    {/each}
  </SearchMenuGroup>

  <SearchMenuGroup divider>
    <SearchMenuItem
      persistent
      text="Carbon docs"
      href="#carbon-docs"
      iconRight={Launch}
    />
  </SearchMenuGroup>
</SearchMenu>

<div data-testid="last-select">{lastSelect}</div>
<div data-testid="last-submit">{lastSubmit}</div>
