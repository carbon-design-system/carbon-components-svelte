<script lang="ts">
  import { CopyButton } from "carbon-components-svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import {
    copyComponentMarkdown,
    formatCopyIconDescription,
  } from "../copy-markdown";

  /** The cache key. */
  export let name: string;
  export let href: string;
  export let bytes = 0;
  export let size: "sm" | "md" | "lg" | "xl" = "md";
  export let tooltipPosition: "top" | "right" | "bottom" | "left" = "bottom";
</script>

<CopyButton
  kind="ghost"
  {size}
  {tooltipPosition}
  copy={() => copyComponentMarkdown(name, href)}
  feedbackIcon={Checkmark}
  iconDescription={formatCopyIconDescription(bytes)}
/>

<style>
  :global(
    [data-floating-portal]
      .bx--tooltip-portal[data-tooltip-type="icon"]
      .bx--tooltip-portal__content
  ) {
    display: block;
    white-space: pre-line;
    text-align: center;
  }
</style>
