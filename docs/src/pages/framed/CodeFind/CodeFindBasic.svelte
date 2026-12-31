<script>
  import {
    ActionBar,
    ActionBarButton,
    ActionBarText,
    CodeEditor,
    CodeFind,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import Search from "carbon-icons-svelte/lib/Search.svelte";

  let field = null;
  let open = true;
  let searchText = "payments";
  let value = `groups:
  - name: instant-payments
    interval: 15s
    rules:
      - alert: PaymentsLate
        expr: payments:settle_seconds:p99 > 10
        for: 2m
        labels:
          severity: critical
          team: payments-core
        annotations:
          summary: "1 of 100 payments takes {{ $value }} s"
          runbook: runbooks/payments-late.md
      - alert: PaymentsRejected
        expr: payments:rejected:rate5m > 0.02
        for: 5m
        labels:
          severity: warning
          team: payments-core
`;
</script>

<div style:display="flex" style:flex-direction="column" style:height="24rem">
  <ActionBar flush labelText="File">
    <ActionBarText grow><strong>instant-payments.yaml</strong></ActionBarText>
    <ActionBarButton
      icon={Search}
      labelText="Find and replace"
      pressed={open}
      on:click={() => (open = !open)}
    />
  </ActionBar>
  <CodeFind bind:open bind:searchText {field} />
  <CodeEditor
    bind:ref={field}
    bind:value
    flush
    hideLabel
    labelText="instant-payments.yaml"
    language="yaml"
    highlight={tokenize}
    height="100%"
  />
</div>
