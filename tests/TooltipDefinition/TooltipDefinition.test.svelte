<script lang="ts">
  import TooltipDefinition from "carbon-components-svelte/TooltipDefinition/TooltipDefinition.svelte";
  import type { ComponentProps } from "svelte";

  export let tooltipText = "Test tooltip text";
  export let open = false;
  export let align: ComponentProps<TooltipDefinition>["align"] = "center";
  export let direction: ComponentProps<TooltipDefinition>["direction"] =
    "bottom";
  export let id = "test-tooltip";
  export let clickToOpen = false;
  export let triggerContent = "Tooltip trigger";
  export let portalTooltip: ComponentProps<TooltipDefinition>["portalTooltip"] =
    undefined;
  export let tooltipClass: string | undefined = undefined;
  export let enterDelayMs = 0;
  export let leaveDelayMs = 0;
  export let tabindex: number | undefined = undefined;
  export let onOpen: () => void = () => {};
  export let onClose: () => void = () => {};
  export let onBlur: () => void = () => {};
  export let onParentKeydown: (event: KeyboardEvent) => void = () => {};
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div on:keydown={onParentKeydown}>
  <TooltipDefinition
    {tooltipText}
    bind:open
    {align}
    {direction}
    {id}
    {clickToOpen}
    {portalTooltip}
    {tooltipClass}
    {enterDelayMs}
    {leaveDelayMs}
    {tabindex}
    on:open={onOpen}
    on:close={onClose}
    on:blur={onBlur}
  >
    {triggerContent}
  </TooltipDefinition>
</div>
