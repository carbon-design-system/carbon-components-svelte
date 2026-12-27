<script lang="ts">
  import TooltipIcon from "carbon-components-svelte/TooltipIcon/TooltipIcon.svelte";
  import Carbon from "carbon-icons-svelte/lib/Carbon.svelte";
  import type { ComponentProps } from "svelte";

  export let open = false;
  export let disabled = false;
  export let direction: ComponentProps<TooltipIcon>["direction"] = "bottom";
  export let icon: ComponentProps<TooltipIcon>["icon"] = Carbon;
  export let size = 16;
  export let portalTooltip: ComponentProps<TooltipIcon>["portalTooltip"] =
    undefined;
  export let tooltipClass: string | undefined = undefined;
  export let enterDelayMs = 0;
  export let leaveDelayMs = 0;
  export let onOpen: () => void = () => {};
  export let onClose: () => void = () => {};
  // Renders a text field outside the tooltip.
  export let withInput = false;
</script>

<TooltipIcon
  tooltipText="Test tooltip text"
  bind:open
  {disabled}
  {direction}
  id="test-tooltip"
  {icon}
  {size}
  {portalTooltip}
  {tooltipClass}
  {enterDelayMs}
  {leaveDelayMs}
  on:open={onOpen}
  on:close={onClose}
/>
{#if withInput}
  <input aria-label="Unrelated" />
{/if}
