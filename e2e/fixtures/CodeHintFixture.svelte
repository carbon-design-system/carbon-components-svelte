<script lang="ts">
  import { CodeEditor, CodeHint, TextArea } from "carbon-components-svelte";
  import type { CodeHintContext } from "carbon-components-svelte/CodeHint/CodeHint.svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { pool } from "./code-editor-texts";
  import { members, names, numbers } from "./code-hint-items";

  let value = pool.replace("  return pool;\n", "  pool\n  return pool;\n");
  let editor: CodeEditor;
  let field: HTMLTextAreaElement | null = null;
  let plain: HTMLTextAreaElement | null = null;

  const AFTER_POOL = /\bpool\.$/;
  const AFTER_TIMEOUT = /\bidleTimeoutMillis: $/;
  const suggest = ({ before }: CodeHintContext) => {
    if (AFTER_POOL.test(before)) return members;
    return AFTER_TIMEOUT.test(before) ? numbers : names;
  };
</script>

<div class="page">
  <div>
    <button type="button" on:click={() => editor.goTo(19, 7)}>Go to pool</button
    >
    <button type="button" on:click={() => editor.goTo(14, 24)}
      >Go to timeout</button
    >
    <button type="button" on:click={() => editor.goTo(3, 1)}>Go to top</button>
  </div>
  <CodeEditor
    bind:this={editor}
    bind:value
    bind:ref={field}
    data-testid="editor"
    flush
    hideLabel
    labelText="pool.ts"
    language="ts"
    highlight={tokenize}
    height="28rem"
    indentWithTab
  />
  <CodeHint {field} items={suggest} language="ts" highlight={tokenize} />

  <TextArea bind:ref={plain} labelText="Condition" rows={2} />
  <CodeHint field={plain} items={names} labelText="Names" />
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
</style>
