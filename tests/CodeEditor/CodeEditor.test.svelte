<script lang="ts">
  import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let problems: ComponentProps<CodeEditor>["problems"] = [];
  export let onFix: (event: CustomEvent) => void = () => {};
</script>

<CodeEditor bind:value {problems} on:fix={onFix} />
<pre data-testid="value">{value}</pre>
