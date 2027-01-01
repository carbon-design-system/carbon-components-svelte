<script>
  import { Button, ButtonSet, MergeView } from "carbon-components-svelte";

  const base = `service: payment-search
image: registry.meridian.example/payment-search:2.3.7
replicas: 3
region: eu-de

http:
  port: 8080
  timeout: 60s
  maxBody: 2Mi

resources:
  cpu: 500m
  memory: 512Mi
  storage: 2Gi

logs:
  level: info
  keep: 30d
`;
  const current = base
    .replace("search:2.3.7", "search:2.4.0")
    .replace("timeout: 60s", "timeout: 30s")
    .replace("cpu: 500m\n  memory: 512Mi", "cpu: 750m\n  memory: 768Mi");
  const incoming = base
    .replace("timeout: 60s", "timeout: 45s")
    .replace("memory: 512Mi", "memory: 1Gi")
    .replace("level: info", "level: warn");

  let result = "";
  let openCount = 0;
  let saved = "";
</script>

<MergeView
  fileName="payment-search.yaml"
  {base}
  current={{ text: current, name: "release/2.4" }}
  incoming={{ text: incoming, name: "Mei Tanaka" }}
  bind:result
  bind:openCount
/>

<ButtonSet style="margin-block-start: 1.5rem">
  <Button disabled={openCount > 0} on:click={() => (saved = result)}>
    Merge
  </Button>
</ButtonSet>

{#if saved}
  <p role="status" style="margin-block-start: 1rem">
    Merged, {saved.split("\n").length - 1} lines
  </p>
{/if}
