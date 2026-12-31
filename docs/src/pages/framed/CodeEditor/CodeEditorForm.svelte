<script>
  import {
    Button,
    CodeEditor,
    createForm,
    Stack,
    TextInput,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  const form = createForm({
    initialValues: {
      name: "Ledger pool exhausted",
      rule: `export const ledger = group("ledger", {
  when: ({ active, max }) => active / max > 0.9,
  for: seconds(30),
  severity: "critical",
});
`,
    },
    required: {
      name: "Enter a name for the alert.",
      rule: "Enter a rule.",
    },
    rules: {
      rule: (value) =>
        value.includes('group("ledger"')
          ? 'There is already a group "ledger". Try "ledger-pool".'
          : "",
    },
    submit: () => {},
  });

  const name = form.field("name");
  const rule = form.field("rule");
</script>

<form use:form.node>
  <Stack gap={6}>
    <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
    <CodeEditor
      labelText="Alert rule"
      helperText="TypeScript. It runs once a minute."
      language="ts"
      highlight={tokenize}
      height="9rem"
      bind:value={$rule.value}
      {...$rule.props}
    />
    <Button type="submit">Save</Button>
  </Stack>
</form>
