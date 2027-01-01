<script>
  import {
    ActionBar,
    ActionBarButton,
    ActionBarText,
    CodeEditor,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import ArrowDown from "carbon-icons-svelte/lib/ArrowDown.svelte";
  import ArrowUp from "carbon-icons-svelte/lib/ArrowUp.svelte";

  let editor;
  let changes = [];
  let saved = `groups:
  - name: instant-payments
    interval: 15s
    rules:
      - alert: PaymentsLate
        expr: payments:settle_seconds:p99 > 10
        for: 2m
        labels:
          severity: critical
          team: payments-core
      # The bank is slow, not us.
      - alert: PaymentsRejected
        expr: payments:rejected:rate5m > 0.02
        for: 5m
        labels:
          severity: warning
          team: payments-core
`;
  let value = `groups:
  - name: instant-payments
    interval: 15s
    rules:
      - alert: PaymentsLate
        expr: payments:settle_seconds:p99 > 8
        for: 2m
        labels:
          severity: critical
          team: payments-core
      - alert: PaymentsRejected
        expr: payments:rejected:rate5m > 0.02
        for: 5m
        labels:
          severity: warning
          team: payments-core
        annotations:
          runbook: runbooks/payments-rejected.md
`;

  $: count = changes.length;
</script>

<div style:display="flex" style:flex-direction="column" style:height="26rem">
  <ActionBar flush labelText="File">
    <ActionBarText grow>instant-payments.yaml</ActionBarText>
    <ActionBarText minWidth="0">
      {count === 1 ? "1 change" : `${count || "No"} changes`}
    </ActionBarText>
    <ActionBarButton
      iconOnly
      icon={ArrowUp}
      labelText="Previous change"
      disabled={count === 0}
      on:click={() => editor.previousChange()}
    />
    <ActionBarButton
      iconOnly
      icon={ArrowDown}
      labelText="Next change"
      disabled={count === 0}
      on:click={() => editor.nextChange()}
    />
    <ActionBarButton
      kind="primary"
      labelText="Save"
      disabled={count === 0}
      on:click={() => (saved = value)}
    />
  </ActionBar>
  <CodeEditor
    bind:this={editor}
    bind:value
    bind:changes
    savedValue={saved}
    flush
    hideLabel
    labelText="instant-payments.yaml"
    language="yaml"
    highlight={tokenize}
    height="100%"
  />
</div>
