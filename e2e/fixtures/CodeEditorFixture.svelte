<script lang="ts">
  import { CodeEditor } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { long, pool } from "./code-editor-texts";

  const params = new URLSearchParams(location.search);
  const count = Number(params.get("count"));

  let value = count ? long(count) : pool;
  let caret: { line: number; column: number } | undefined;
  let editor: CodeEditor;

  const place = (text: string, part: string) => {
    const lines = text.split("\n");
    const index = lines.findIndex((line) => line.includes(part));
    const column = (lines[index]?.indexOf(part) ?? 0) + 1;
    return { line: index + 1, column, endColumn: column + part.length };
  };

  $: problems = [
    {
      ...place(value, '"30s"'),
      text: "Needs a number of milliseconds",
      fix: { text: "Use 30_000", value: "30_000" },
    },
    {
      ...place(value, "eror"),
      text: `Property eror does not exist on type Logger${
        params.has("long") ? ", which has debug, info, warn and error" : ""
      }`,
      fix: { text: "Use error", value: "error" },
    },
  ].filter(({ line }) => line > 0);
</script>

<div class="page">
  <div class="row">
    <button type="button" on:click={() => editor.goTo(17, 40)}>Go to 17</button>
    <span data-testid="caret"
      >{caret ? `${caret.line}:${caret.column}` : ""}</span
    >
  </div>
  <CodeEditor
    bind:this={editor}
    bind:value
    bind:caret
    data-testid="editor"
    flush
    hideLabel
    labelText="pool.ts"
    language="ts"
    highlight={tokenize}
    height={params.get("height") ?? "26rem"}
    indentWithTab={!params.has("plain")}
    problems={count ? [] : problems}
  />
  <form on:submit|preventDefault>
    <CodeEditor
      name="query"
      data-testid="form"
      flush
      hideLabel
      labelText="Query"
      height="auto"
      value={'{\n\t"region": "eu-de"\n}'}
      language="json"
      highlight={tokenize}
      tabSize={4}
      indent="tabs"
    />
    <button type="reset">Reset</button>
  </form>
  <CodeEditor
    readonly
    data-testid="readonly"
    flush
    hideLabel
    labelText="Generated"
    height="6rem"
    value={'// Generated, don\'t edit.\nexport const REGIONS = ["eu-de", "us-south"];\n'}
  />
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .row {
    display: flex;
    gap: 16px;
  }
</style>
