<svelte:options accessors />

<script lang="ts">
  import ExpandableTile from "carbon-components-svelte/Tile/ExpandableTile.svelte";

  export let tileMaxHeight = 100;
  export let tilePadding = 50;
</script>

<ExpandableTile data-testid="bound" bind:tileMaxHeight bind:tilePadding>
  <div slot="above">Above bound</div>
  <div slot="below">Below bound</div>
</ExpandableTile>

<!-- Expandable tile with interactive content (link) in "above" slot -->
<ExpandableTile
  data-testid="interactive"
  id="interactive-tile"
  hasInteractiveContent
>
  <div slot="above">
    <a href="https://example.com">Learn more</a>
  </div>
  <div slot="below">Below the fold</div>
</ExpandableTile>
