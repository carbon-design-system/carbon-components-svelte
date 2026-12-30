<script>
  import { CodeEditor } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  let value = `{
  "service": "ledger-writer",
  "replicas": 3,
  "regions": ["eu-de", "us-south"],
  "idleTimeout": 30000
}
`;
</script>

<CodeEditor
  bind:value
  labelText="deploy.json"
  language="json"
  highlight={tokenize}
  height="12rem"
/>
