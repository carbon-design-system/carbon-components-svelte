<script lang="ts">
  import {
    Coachmark,
    Link,
    Toggletip,
    Tooltip,
  } from "carbon-components-svelte";
  import Information from "carbon-icons-svelte/lib/Information.svelte";

  const kind = new URLSearchParams(location.search).get("kind") ?? "toggletip";

  export let place: string;
</script>

<div data-testid={place}>
  {#if kind === "toggletip"}
    <Toggletip portalTooltip={false} iconDescription={place}>
      <Information data-testid="{place}-icon" />
      <Link href="#runs">Show the runs</Link>
      <Link visited href="#days">Show the days</Link>
    </Toggletip>
  {:else if kind === "tooltip"}
    <Tooltip portalTooltip={false} iconDescription={place}>
      <Information data-testid="{place}-icon" />
      <Link href="#runs">Show the runs</Link>
      <Link visited href="#days">Show the days</Link>
    </Tooltip>
  {:else}
    <Coachmark portalTooltip={false} titleText="Two days are missing">
      <Information data-testid="{place}-icon" />
      <Link href="#runs">Show the runs</Link>
      <Link visited href="#days">Show the days</Link>
    </Coachmark>
  {/if}
</div>
