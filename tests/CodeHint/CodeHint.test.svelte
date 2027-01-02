<script lang="ts">
  import CodeHint from "carbon-components-svelte/CodeHint/CodeHint.svelte";
  import type { ComponentProps } from "svelte";

  export let items: ComponentProps<CodeHint>["items"] = [];
  export let value = "";
  export let readonly = false;
  export let props = {};
  export let onSelect: (event: CustomEvent) => void = () => {};

  let field: HTMLTextAreaElement | null = null;
</script>

<textarea bind:this={field} bind:value {readonly} aria-label="Code"></textarea>
<CodeHint {field} {items} {...props} on:select={onSelect} />
