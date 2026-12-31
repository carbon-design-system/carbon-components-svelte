<script lang="ts">
  import {
    Button,
    CodeEditor,
    createForm,
    TextArea,
    TextInput,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { alertRule } from "./code-editor-texts";

  const query = new URLSearchParams(location.search);
  const common = {
    helperText: "TypeScript. It runs once a minute.",
    language: "ts",
    highlight: tokenize,
    height: "11.625rem",
  };
  const states = { ...common, value: alertRule };
  const problems = [
    {
      line: 7,
      column: 15,
      endColumn: 23,
      text: "There is no severity “urgent”",
      fix: { text: "Use critical", value: '"critical"' },
    },
  ];

  const form = createForm({
    id: "alert",
    initialValues: { name: "Ledger pool exhausted", rule: alertRule },
    required: { rule: "Enter a rule." },
    rules: {
      rule: (value) =>
        value.includes("LedgerPool")
          ? "payments-eu already has a rule group “ledger”"
          : "",
    },
    submit: () => {},
  });
  const name = form.field("name");
  const rule = form.field("rule");
</script>

{#if query.get("view") === "form"}
  <form use:form.node>
    <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
    <CodeEditor
      {...common}
      labelText="Alert rule"
      problems={$rule.value.includes('"urgent"') ? problems : []}
      bind:value={$rule.value}
      {...$rule.props}
    />
    <TextArea
      labelText="What to do"
      rows={3}
      helperText="Goes out with the alert."
      value="Restart the settlement router, then check the ledger."
    />
    <Button type="submit">Save</Button>
  </form>
{:else if query.get("view") === "fills"}
  <div class="pane">
    <CodeEditor
      {...states}
      height="100%"
      invalid
      invalidText="payments-eu already has a rule group “ledger”"
      labelText="Alert rule"
    />
  </div>
{:else}
  <main>
    <CodeEditor {...states} labelText="Default" />
    <CodeEditor {...states} {problems} labelText="A problem in a line" />
    <CodeEditor
      {...states}
      invalid
      invalidText="payments-eu already has a rule group “ledger”"
      labelText="Error"
    />
    <CodeEditor
      {...states}
      warn
      warnText="It would have fired 212 times in the last 7 days"
      labelText="Warning"
    />
    <CodeEditor {...states} readonly labelText="Read only" />
    <CodeEditor {...states} disabled {problems} labelText="Disabled" />
  </main>
{/if}

<style>
  .pane {
    block-size: 20rem;
    max-inline-size: 38rem;
  }

  form {
    display: grid;
    max-inline-size: 38rem;
    padding: 2rem;
    gap: 1.5rem;
    justify-items: stretch;
  }

  main {
    display: grid;
    align-items: start;
    padding: 2rem;
    gap: 1.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  }
</style>
