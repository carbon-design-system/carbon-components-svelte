<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ActionBarText,
    CodeEditor,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import type { ComponentProps } from "svelte";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { alertGroup, alertGroupEdited, long } from "./code-editor-texts";

  const params = new URLSearchParams(location.search);
  const count = Number(params.get("count"));
  const common = { highlight: tokenize, language: count ? "ts" : "yaml" };

  let saved = count ? long(count) : alertGroup;
  let value = count
    ? saved
        .split("\n")
        .map((line, i) => (i % 100 === 50 ? `${line} // edited` : line))
        .join("\n")
    : alertGroupEdited;
  let changes: NonNullable<ComponentProps<CodeEditor>["changes"]> = [];
  let editor: CodeEditor;

  const small = alertGroup.split("\n").slice(0, 9).join("\n");
  const smallEdited = small
    .replace("15s", "30s")
    .replace("    rules:\n", "    limit: 20\n    rules:\n")
    .replace("        expr: |\n", "");
  const field = {
    ...common,
    savedValue: small,
    value: smallEdited,
    height: "13rem",
    problems: [{ line: 3, column: 15, text: "Too long" }],
  };

  $: index = value.split("\n").findIndex((line) => line.includes("urgent"));
  $: problems =
    index === -1
      ? []
      : [
          {
            line: index + 1,
            column: 21,
            text: 'There is no severity "urgent"',
            fix: { text: "Use critical", value: "critical" },
          },
        ];
</script>

{#if params.get("view") === "fields"}
  <main>
    <CodeEditor {...field} labelText="Changed" />
    <CodeEditor
      {...field}
      invalid
      invalidText="This rule can't be saved"
      labelText="Error"
    />
    <CodeEditor {...field} readonly labelText="Read-only" />
    <CodeEditor {...field} disabled labelText="Disabled" />
    <CodeEditor {...field} savedValue="" labelText="Empty before" />
    <CodeEditor
      {...field}
      value=""
      problems={[]}
      labelText="Everything removed"
    />
    <CodeEditor
      {...field}
      savedValue={"on:\n  push:\n  pull_request:\n"}
      value="  push:"
      problems={[]}
      labelText="Removed on both sides"
    />
  </main>
{:else}
  <div class="page">
    <ActionBar flush labelText="File">
      <ActionBarText grow>instant-payments.yaml</ActionBarText>
      <ActionBarText minWidth="0">
        {changes.length === 1
          ? "1 change"
          : `${changes.length || "No"} changes`}
      </ActionBarText>
      <ActionBarButton
        labelText="Previous"
        disabled={changes.length === 0}
        on:click={() => editor.previousChange()}
      />
      <ActionBarButton
        labelText="Next"
        disabled={changes.length === 0}
        on:click={() => editor.nextChange()}
      />
      <ActionBarButton
        kind="primary"
        labelText="Save"
        disabled={changes.length === 0}
        on:click={() => (saved = value)}
      />
    </ActionBar>
    <CodeEditor
      bind:this={editor}
      bind:value
      bind:changes
      {...common}
      savedValue={saved}
      {problems}
      flush
      hideLabel
      labelText="instant-payments.yaml"
      height="100%"
    />
  </div>
{/if}

<style>
  :global(body) {
    margin: 0;
  }

  .page {
    display: flex;
    flex-direction: column;
    block-size: 40rem;
  }

  main {
    display: grid;
    align-items: start;
    padding: 1.5rem;
    gap: 1.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  }
</style>
