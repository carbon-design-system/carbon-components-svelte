<script lang="ts">
  import { ClickableTile } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";

  let clicked = false;
</script>

<ClickableTile data-testid="clickable-tile" bind:clicked>
  Clickable tile content
</ClickableTile>
<div data-testid="clicked-state">{clicked}</div>

<!-- At one of these widths, the last line reaches the icon's corner. -->
{#each [200, 224, 248, 272, 296] as width (width)}
  <div data-testid="icon-{width}" style="inline-size: {width}px">
    <ClickableTile href="#tile" icon={Launch}>
      Failed at 14:08. The certificate expired on Dec 21.
    </ClickableTile>
  </div>
{/each}
