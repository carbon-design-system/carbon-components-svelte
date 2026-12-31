<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ActionBarText,
    CodeEditor,
    CodeFind,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { alertRules } from "./code-editor-texts";

  const query = new URLSearchParams(location.search);
  const isLive = query.get("view") === "live";
  const editor = {
    flush: true,
    hideLabel: true,
    height: "100%",
    language: "yaml",
    highlight: tokenize,
  };
  const problems = [
    {
      line: 5,
      column: 15,
      endColumn: 23,
      text: "There is no severity “critical”",
    },
  ];
  const panes = [
    { id: "matches", searchText: "payments", replaceText: "sepa" },
    { id: "empty", searchText: "" },
    { id: "none", searchText: "reliabilty", replaceText: "oncall" },
    { id: "problem", searchText: "critical", matchCase: true },
    { id: "readonly", searchText: "settle", readonly: true },
    { id: "narrow", searchText: "payments", width: "24.375rem" },
    { id: "small", searchText: "payments", size: "sm", width: "20rem" },
  ] as const;

  const fields: Record<string, HTMLTextAreaElement | null> = {};
  let value = alertRules.repeat(Number(query.get("times") ?? 4));
  let open = false;
  let field: HTMLTextAreaElement | null = null;
</script>

{#if isLive}
  <div class="pane live">
    <ActionBar flush labelText="File">
      <ActionBarText grow>alerts.yaml</ActionBarText>
      <ActionBarButton
        labelText="Find"
        pressed={open}
        on:click={() => (open = !open)}
      />
    </ActionBar>
    <CodeFind bind:open {field} />
    <CodeEditor
      {...editor}
      bind:ref={field}
      bind:value
      labelText="alerts.yaml"
    />
  </div>
  <output data-testid="value">{value}</output>
{:else}
  <main>
    {#each panes as { id, ...pane } (id)}
      <div
        class="pane"
        data-testid={id}
        style:max-inline-size={"width" in pane ? pane.width : undefined}
      >
        <CodeFind
          open
          field={fields[id]}
          aria-label="Search {id}"
          searchText={pane.searchText}
          replaceText={"replaceText" in pane ? pane.replaceText : ""}
          matchCase={"matchCase" in pane}
          size={"size" in pane ? pane.size : "md"}
        />
        <CodeEditor
          {...editor}
          bind:ref={fields[id]}
          value={alertRules}
          labelText="alerts.yaml ({id})"
          readonly={"readonly" in pane}
          problems={id === "problem" ? problems : []}
        />
      </div>
    {/each}
  </main>
{/if}

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 1.5rem;
  }

  .pane {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--cds-border-subtle);
    block-size: 20rem;
    min-inline-size: 0;
  }

  .live {
    max-inline-size: 60rem;
    block-size: 24rem;
  }

  output {
    display: block;
    white-space: pre;
  }
</style>
