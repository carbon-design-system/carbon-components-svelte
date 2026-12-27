<script lang="ts">
  import SearchMenu from "carbon-components-svelte/SearchMenu/SearchMenu.svelte";
  import SearchMenuItem from "carbon-components-svelte/SearchMenu/SearchMenuItem.svelte";
</script>

<SearchMenu placeholder="Search..." labelText="Search">
  <SearchMenuItem
    text="4500231902"
    secondaryLabel="Spring series"
    endText="Draft"
    current
  />
  <SearchMenuItem
    text="4500229417"
    secondaryLabel="Flange bolts"
    endText="Sent"
  />
</SearchMenu>
