<script>
  import { CodeEditor, CodeHint } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  const names = [
    { text: "request", secondary: "Request" },
    { text: "region", secondary: "string" },
    { text: "limit", secondary: "number" },
    { text: "payments", secondary: "Table" },
    { text: "refunds", secondary: "Table" },
  ];
  const members = [
    {
      text: "list",
      secondary: "Promise<Row[]>",
      group: "Read",
      insertText: "list()",
      code: "Table.list(options?: ListOptions): Promise<Row[]>",
      description: "Returns the newest rows first, 50 unless you set a limit.",
    },
    {
      text: "find",
      secondary: "Promise<Row>",
      group: "Read",
      insertText: "find()",
      code: "Table.find(id: string): Promise<Row>",
      description: "Returns one row, and throws when there is none.",
    },
    {
      text: "count",
      secondary: "Promise<number>",
      group: "Read",
      insertText: "count()",
    },
    {
      text: "insert",
      secondary: "Promise<Row>",
      group: "Write",
      insertText: "insert()",
    },
    {
      text: "remove",
      secondary: "Promise<void>",
      group: "Write",
      insertText: "remove()",
    },
  ];

  let field = null;
  let value = `router.get("/payments", async (request) => {
  const { region, limit } = request.query;
  return payments
});
`;

  function suggest({ before }) {
    return /\b(payments|refunds)\.$/.test(before) ? members : names;
  }
</script>

<CodeEditor
  bind:value
  bind:ref={field}
  flush
  hideLabel
  labelText="payments.ts"
  language="ts"
  highlight={tokenize}
  height="20rem"
/>
<CodeHint {field} items={suggest} language="ts" highlight={tokenize} />
