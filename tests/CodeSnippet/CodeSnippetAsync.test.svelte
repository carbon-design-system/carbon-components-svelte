<script lang="ts">
  import CodeSnippet from "carbon-components-svelte/CodeSnippet/CodeSnippet.svelte";
  import type { ComponentProps } from "svelte";

  export let type: ComponentProps<CodeSnippet>["type"];
  export let copy: ((code: string) => void | Promise<void>) | undefined =
    undefined;
  export let onCopy = () => {};
  export let onCopyError = (_detail: { error: unknown }) => {};
  export let tooltipPosition: ComponentProps<CodeSnippet>["tooltipPosition"] =
    "bottom";
  export let onMouseEnter = (_event: MouseEvent) => {};
  export let onMouseEnterCopyButton = (_event: MouseEvent) => {};
  export let onMouseleaveCopyButton = (_event: MouseEvent) => {};
</script>

<CodeSnippet
  {type}
  code="npm install --save @carbon/icons"
  {...copy ? { copy } : {}}
  {tooltipPosition}
  on:copy={onCopy}
  on:copy:error={(event) => onCopyError(event.detail)}
  on:mouseenter={onMouseEnter}
  on:mouseenter:copy-button={(event) => onMouseEnterCopyButton(event.detail)}
  on:mouseleave:copy-button={(event) => onMouseleaveCopyButton(event.detail)}
/>
