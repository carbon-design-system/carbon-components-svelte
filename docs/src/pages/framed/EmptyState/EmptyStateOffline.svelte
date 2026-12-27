<script>
  import {
    EmptyState,
    InlineNotification,
    ListItem,
    Stack,
    Tile,
    Toggle,
    UnorderedList,
  } from "carbon-components-svelte";
  import OperateOffline from "carbon-pictograms-svelte/lib/OperateOffline.svelte";
  import { onMount } from "svelte";

  let online = true;

  // Reports are cached, so they stay readable offline. Usage is live.
  const reports = ["Invoices by month", "Spend by service"];

  onMount(() => {
    online = navigator.onLine;
    const update = () => (online = navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  });
</script>

<Stack gap={5}>
  <!-- Stands in for the browser's offline event in this demo. -->
  <Toggle
    labelText="Offline"
    toggled={!online}
    on:toggle={(e) => (online = !e.detail.toggled)}
  />
  {#if !online}
    <InlineNotification
      kind="warning"
      lowContrast
      hideCloseButton
      title="You're offline"
      subtitle="Saved reports still open. Usage comes back when you reconnect."
    />
  {/if}
  <Tile>
    <h3>Reports</h3>
    <UnorderedList>
      {#each reports as report (report)}
        <ListItem>{report}</ListItem>
      {/each}
    </UnorderedList>
  </Tile>
  <Tile>
    <h3>Usage</h3>
    {#if online}
      <p>4,120 requests this week</p>
    {:else}
      <EmptyState kind="offline" size="sm" headingLevel={4}>
        <OperateOffline slot="illustration" />
      </EmptyState>
    {/if}
  </Tile>
</Stack>
