<script lang="ts">
  import TooltipIcon from "carbon-components-svelte/TooltipIcon/TooltipIcon.svelte";
  import Carbon from "carbon-icons-svelte/lib/Carbon.svelte";
  import type { ComponentProps } from "svelte";

  export let tooltipText = "Test tooltip text";
  export let open = false;
  export let disabled = false;
  export let align: ComponentProps<TooltipIcon>["align"] = "center";
  export let direction: ComponentProps<TooltipIcon>["direction"] = "bottom";
  export let id = "test-tooltip";
  export let icon = Carbon;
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
  {tooltipText}
  bind:open
  {disabled}
  {align}
  {direction}
  {id}
  {icon}
  {size}
  {portalTooltip}
  {tooltipClass}
  {enterDelayMs}
  {leaveDelayMs}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
  on:focus
  on:open={onOpen}
  on:close={onClose}
>
  <slot name="tooltipText" />
  <slot />
</TooltipIcon>
{#if withInput}
  <input aria-label="Unrelated" />
{/if}
