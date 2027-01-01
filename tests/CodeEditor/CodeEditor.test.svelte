<script lang="ts">
  import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let problems: ComponentProps<CodeEditor>["problems"] = [];
  export let highlight: ComponentProps<CodeEditor>["highlight"] = undefined;
  export let onFix: (event: CustomEvent) => void = () => {};
  export let closed = false;
  export let savedValue: string | undefined = undefined;

  let changes: ComponentProps<CodeEditor>["changes"] = [];
</script>

<fieldset disabled={closed}>
  <CodeEditor
    bind:value
    bind:changes
    {savedValue}
    {problems}
    {highlight}
    on:fix={onFix}
  />
</fieldset>
<pre data-testid="value">{value}</pre>
<pre data-testid="changes">{(changes ?? [])
    .map(({ kind, line, endLine }) => `${kind} ${line}-${endLine}`)
    .join()}</pre>
