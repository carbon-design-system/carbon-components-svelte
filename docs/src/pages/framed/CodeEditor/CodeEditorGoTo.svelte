<script>
  import { Button, CodeEditor, Stack, Text } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  const names = ["accounts", "batches", "ledger", "payments", "refunds"];

  let editor;
  let caret;
  let value = names
    .map(
      (name) => `router.get("/${name}", async (request) => {
  const { limit = 50 } = request.query;
  return ${name}.list({ limit });
});
`,
    )
    .join("\n");
</script>

<Stack gap={3}>
  <CodeEditor
    bind:this={editor}
    bind:value
    bind:caret
    flush
    hideLabel
    labelText="routes.ts"
    language="ts"
    highlight={tokenize}
    height="10rem"
    indentWithTab
  />
  <Stack orientation="horizontal" gap={5}>
    <Button size="small" kind="tertiary" on:click={() => editor.goTo(21, 13)}>
      Go to refunds
    </Button>
    <Text>{caret ? `Line ${caret.line}, column ${caret.column}` : ""}</Text>
  </Stack>
</Stack>
