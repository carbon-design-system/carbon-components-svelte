<svelte:options accessors />

<script lang="ts">
  import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<LogViewer>;

  export let items: NonNullable<Props["items"]> = [];
  export let searchText = "";
  export let matchesOnly = false;
  export let collapseRepeats = false;
  export let minLevel: Props["minLevel"] = undefined;
  export let filter: Props["filter"] = undefined;
  export let matches: Props["matches"] = [];
  export let currentMatch: Props["currentMatch"] = null;
  export let levelCounts: Props["levelCounts"] = undefined;

  let log: LogViewer;

  export const next = () => log.nextMatch();
  export const previous = () => log.previousMatch();
</script>

<LogViewer
  bind:this={log}
  followEnd={false}
  {items}
  {searchText}
  {matchesOnly}
  {collapseRepeats}
  {minLevel}
  {filter}
  bind:matches
  bind:currentMatch
  bind:levelCounts
/>
