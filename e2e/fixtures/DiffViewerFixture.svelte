<script lang="ts">
  import { Checkbox, DiffViewer } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import { after, before } from "./diff-viewer-texts";

  const params = new URLSearchParams(location.search);
</script>

<div class="page">
  <DiffViewer
    data-testid="diff"
    fileName="src/retry/RetryPolicy.java"
    oldText={before}
    newText={after}
    highlight={tokenize}
    language="ts"
    wrapText={params.has("wrap")}
  >
    <Checkbox slot="actions" labelText="Viewed" />
  </DiffViewer>
  <DiffViewer
    data-testid="new"
    fileName="scripts/restart.sh"
    newText={"#!/bin/sh\nset -eu\nsystemctl restart ledger-pool\n"}
  />
  <DiffViewer
    data-testid="renamed"
    previousFileName="docs/pool.md"
    fileName="docs/ledger-pool.md"
    oldText={before}
    newText={before}
  />
  <DiffViewer
    data-testid="line-endings"
    fileName="docs/runbook.md"
    oldText={"one\r\ntwo\r\n"}
    newText={"one\ntwo\n"}
  />
  <DiffViewer
    data-testid="binary"
    fileName="lib/simulator.jar"
    note="Binary, 4.1 MB → 4.3 MB"
  />
  <DiffViewer
    data-testid="equal"
    fileName="gradle.properties"
    oldText="a=1"
    newText="a=1"
  />
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
</style>
