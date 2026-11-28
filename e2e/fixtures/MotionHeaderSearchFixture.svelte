<script lang="ts">
  import {
    Header,
    HeaderSearch,
    HeaderUtilities,
    SearchMenuItem,
  } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import Time from "carbon-icons-svelte/lib/Time.svelte";

  // Slow enough to inspect mid-exit.
  const transition = { duration: "slow02" } as const;

  const results = [
    { href: "#a", text: "Databases" },
    { href: "#b", text: "Data Store for Memcache" },
  ];
</script>

<Header companyName="E2E" platformName="Header search">
  <HeaderUtilities>
    <HeaderSearch
      {transition}
      id="results"
      labelText="Search results"
      {results}
    />
    <HeaderSearch {transition} id="rich" labelText="Search rich">
      <svelte:fragment slot="menu">
        <SearchMenuItem text="Databases" icon={Time} />
        <SearchMenuItem text="Data Store for Memcache" iconRight={Launch} />
      </svelte:fragment>
    </HeaderSearch>
  </HeaderUtilities>
</Header>
