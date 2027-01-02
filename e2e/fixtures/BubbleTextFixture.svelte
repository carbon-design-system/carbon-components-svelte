<script lang="ts">
  import { Coachmark, Toggletip, Tooltip } from "carbon-components-svelte";
  import BubbleParts from "./BubbleParts.svelte";

  const kind = new URLSearchParams(location.search).get("kind") ?? "toggletip";
</script>

<main>
  {#if kind === "toggletip"}
    <Toggletip iconDescription="Open"><BubbleParts /></Toggletip>
  {:else if kind === "tooltip"}
    <Tooltip iconDescription="Open"><BubbleParts /></Tooltip>
  {:else}
    <Coachmark titleText="Two days are missing"><BubbleParts /></Coachmark>
  {/if}
</main>
