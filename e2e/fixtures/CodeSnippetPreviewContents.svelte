<script lang="ts">
  import { CodeSnippet, CopyButton, CopyInput } from "carbon-components-svelte";

  const lines = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join(
    "\n",
  );
</script>

<div data-case="copy-input">
  <CopyInput labelText="API token" value="sk-1234567890abcdef" />
</div>
<div data-case="copy-button"><CopyButton text="us-east-1" /></div>
<div data-case="single"><CodeSnippet code="npm install" /></div>
<div data-case="multi"><CodeSnippet type="multi" code={lines} /></div>
<div data-case="title">
  <CodeSnippet type="multi" title="app.js" code={lines} />
</div>
<div data-case="no-copy">
  <CodeSnippet type="multi" hideCopyButton code={lines} />
</div>
<div data-case="inline"><CodeSnippet type="inline" code="bun add" /></div>
<div data-case="pre">
  <pre>Plain preformatted text</pre>
  <code>code</code>
</div>
