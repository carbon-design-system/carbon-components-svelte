<script lang="ts">
  import PortalTooltip from "carbon-components-svelte/Portal/PortalTooltip.svelte";

  export let open = false;

  let anchor: HTMLElement | null = null;
</script>

<div data-testid="anchor" bind:this={anchor}>Anchor element</div>

<PortalTooltip {anchor} {open} text="Tooltip text" />
