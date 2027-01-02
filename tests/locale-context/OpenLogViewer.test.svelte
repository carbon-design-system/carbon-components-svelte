<script lang="ts">
  import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";

  const line = { id: 1, text: "Started", time: Date.UTC(2026, 10, 6, 12) };
</script>

<LogViewer {...$$restProps} items={[line]} selection={{ from: 1, to: 1 }}>
  <p slot="details">Details</p>
</LogViewer>
