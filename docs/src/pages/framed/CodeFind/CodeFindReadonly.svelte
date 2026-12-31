<script>
  import { CodeEditor, CodeFind } from "carbon-components-svelte";

  let field = null;
  const regions = ["eu-de", "eu-gb", "us-south", "us-east", "jp-tok"];
  const value = regions
    .map((region) => `${region}.host=ledger-db.${region}.internal`)
    .join("\n");
</script>

<CodeFind open searchText="eu-" {field} />
<CodeEditor
  bind:ref={field}
  {value}
  readonly
  flush
  hideLabel
  labelText="regions.properties"
  height="auto"
/>
