<script lang="ts">
  import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
  import CodeFind from "carbon-components-svelte/CodeFind/CodeFind.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let open = false;
  export let searchText = "";
  export let replaceText = "";
  export let readonly = false;
  export let currentMatch: ComponentProps<CodeEditor>["currentMatch"] = null;

  let editor: CodeEditor;
  let field: HTMLTextAreaElement | null = null;

  export const getEditor = () => editor;
</script>

<button type="button" on:click={() => (open = !open)}>Toggle</button>
<CodeFind bind:open bind:searchText bind:replaceText {field} />
<CodeEditor
  bind:this={editor}
  bind:ref={field}
  bind:value
  bind:currentMatch
  {readonly}
  labelText="Code"
/>
<pre data-testid="value">{value}</pre>
<pre data-testid="current">{JSON.stringify(currentMatch)}</pre>
