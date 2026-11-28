<script lang="ts">
  import {
    Header,
    HeaderSearch,
    HeaderUtilities,
    SearchMenuItem,
  } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import Time from "carbon-icons-svelte/lib/Time.svelte";
</script>

<Header companyName="E2E" platformName="Header search">
  <HeaderUtilities>
    <HeaderSearch id="rich" labelText="Search rich">
      <svelte:fragment slot="menu">
        <SearchMenuItem text="Databases" icon={Time} />
        <SearchMenuItem text="Data Store for Memcache" iconRight={Launch} />
      </svelte:fragment>
    </HeaderSearch>
  </HeaderUtilities>
</Header>
