<script lang="ts">
  import { Checkbox, DiffViewer } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { after, before } from "./diff-viewer-texts";

  // A line of spaces, and an empty line that is new.
  const oldText = before.replace("Set;\n\n", "Set;\n  \n");
  const newText = after
    .replace("Set;\n\n", "Set;\n  \n")
    .replace("  Duration next", "\n  Duration next");
</script>

<DiffViewer
  data-testid="diff"
  fileName="src/retry/RetryPolicy.java"
  {oldText}
  {newText}
  highlight={tokenize}
  language="ts"
  sideBySide
>
  <Checkbox slot="actions" labelText="Viewed" />
</DiffViewer>
<DiffViewer
  data-testid="new"
  fileName="scripts/restart.sh"
  newText={"#!/bin/sh\nset -eu\n"}
  sideBySide
/>
