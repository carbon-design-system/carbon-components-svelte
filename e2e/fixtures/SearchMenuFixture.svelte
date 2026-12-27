<script lang="ts">
  import {
    Header,
    HeaderSearch,
    HeaderUtilities,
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

  // `?header` is the same menu in a header, and `?loading` has no results yet.
  const inHeader = params.has("header");
  const loading = params.has("loading");

  // `?switcher` is a menu to change from one order to another.
  const switcher = params.has("switcher");
  const orders = [
    { text: "4500231902", secondaryLabel: "Spring series", endText: "Draft" },
    { text: "4500229417", secondaryLabel: "Flange bolts", endText: "Sent" },
    { text: "4500231640", secondaryLabel: "Ostsee Guss", endText: "Sent" },
  ];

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

{#if inHeader}
  <Header companyName="IBM" platformName="Cloud">
    <HeaderUtilities>
      <HeaderSearch bind:value {loading} data-testid="header-search">
        <svelte:fragment slot="menu">
          <SearchMenuGroup label="Results">
            {#each results as text (text)}
              <SearchMenuItem {text} />
            {/each}
          </SearchMenuGroup>
        </svelte:fragment>
        <svelte:fragment slot="noResults"
          >Nothing found for "{value}"</svelte:fragment
        >
      </HeaderSearch>
    </HeaderUtilities>
  </Header>
{/if}

{#if switcher}
  <div style="inline-size: 20rem; block-size: 17rem">
    <SearchMenu labelText="Find an order" placeholder="Find an order">
      <SearchMenuGroup label="Norvik Fasteners AS">
        {#each orders as order, i (order.text)}
          <SearchMenuItem {...order} current={i === 0} disabled={i === 2} />
        {/each}
      </SearchMenuGroup>
      <SearchMenuItem
        persistent
        text="All open orders"
        endText="48"
        iconRight={Launch}
        href="#orders"
      />
    </SearchMenu>
  </div>
{/if}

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
