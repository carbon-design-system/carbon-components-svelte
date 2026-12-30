<script>
  import { Box, Button, Stack, VirtualList } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const events = [
    "GET /v1/invoices 200 in 34 ms",
    "Refreshed the exchange rates",
    "POST /v1/payments 201 in 118 ms",
    "Retrying ledger-writer, attempt 2 of 5",
    "GET /v1/customers/7731 200 in 21 ms",
  ];

  const makeLine = (id) => ({ id, text: events[id % events.length] });

  let lines = Array.from({ length: 200 }, (_, id) => makeLine(id));
  let list;
  let atEnd = true;

  onMount(() => {
    const interval = setInterval(() => {
      lines = [...lines, makeLine(lines.length)];
    }, 1000);
    return () => clearInterval(interval);
  });
</script>

<Stack gap={5}>
  <VirtualList
    bind:this={list}
    bind:atEnd
    followEnd
    labelText="Events of checkout-api"
    items={lines}
    itemHeight={32}
    containerHeight={240}
    getKey={(line) => line.id}
    let:item
  >
    <Box display="flex" align="center" height="32px" paddingX={5}>
      {item.text}
    </Box>
  </VirtualList>
  <Button
    size="small"
    kind="tertiary"
    disabled={atEnd}
    on:click={() => list.scrollToIndex(lines.length - 1)}
  >
    Jump to latest
  </Button>
</Stack>
