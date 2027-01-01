<script>
  import {
    InlineNotification,
    MergeView,
    NotificationActionButton,
  } from "carbon-components-svelte";

  const base = `port: 8080
timeout: 60s
maxBody: 2Mi

cpu: 500m
memory: 512Mi
`;
  const current = base
    .replace("timeout: 60s", "timeout: 30s")
    .replace("memory: 512Mi", "memory: 768Mi");
  const older = base
    .replace("timeout: 60s", "timeout: 45s")
    .replace("memory: 512Mi", "memory: 1Gi");
  const newer = older.replace("memory: 1Gi", "memory: 2Gi");

  let incoming = older;
</script>

{#if incoming !== newer}
  <InlineNotification
    lowContrast
    hideCloseButton
    kind="info"
    title="Mei Tanaka saved a newer version."
  >
    <NotificationActionButton
      slot="actions"
      on:click={() => (incoming = newer)}
    >
      Show it
    </NotificationActionButton>
  </InlineNotification>
{/if}

<MergeView
  fileName="http.yaml"
  {base}
  current={{ text: current, name: "release/2.4" }}
  incoming={{ text: incoming, name: "Mei Tanaka" }}
/>
