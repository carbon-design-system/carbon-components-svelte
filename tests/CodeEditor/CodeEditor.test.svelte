<script lang="ts">
  import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let problems: ComponentProps<CodeEditor>["problems"] = [];
  export let highlight: ComponentProps<CodeEditor>["highlight"] = undefined;
  export let onFix: (event: CustomEvent) => void = () => {};
  export let closed = false;
</script>

<fieldset disabled={closed}>
  <CodeEditor bind:value {problems} {highlight} on:fix={onFix} />
</fieldset>
<pre data-testid="value">{value}</pre>
