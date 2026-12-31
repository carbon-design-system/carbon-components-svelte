<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ActionBarItem,
    Search,
    SearchMatches,
    Stack,
  } from "carbon-components-svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";

  const count = 17;
  const position = 3;
</script>

<Stack gap={5}>
  {#each ["xs", "sm", "lg", "xl"] as const as size (size)}
    <div data-alone={size} style="display: flex">
      <Search {size} labelText="Search {size}" value="refused" />
      <SearchMatches {size} {count} {position} />
    </div>
  {/each}
  <div data-alone="empty" style="display: flex">
    <Search labelText="Search nothing" />
    <SearchMatches />
  </div>
  {#each ["xs", "sm", "md", "lg"] as const as size (size)}
    <div>
      <ActionBar flush {size} labelText="Bar {size}">
        <ActionBarItem grow minWidth="8rem">
          <Search labelText="Find {size}" value="refused" />
        </ActionBarItem>
        <SearchMatches {count} {position} />
        <ActionBarButton labelText="Replace" />
        <ActionBarButton labelText="Download" icon={Download} />
      </ActionBar>
    </div>
  {/each}
  <ActionBar labelText="Plain bar">
    <ActionBarItem grow minWidth="8rem">
      <Search labelText="Find in a plain bar" value="refusal" />
    </ActionBarItem>
    <SearchMatches count={0} />
  </ActionBar>
</Stack>
