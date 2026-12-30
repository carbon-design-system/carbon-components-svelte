<script>
  import { Box, Button, Stack, VirtualList } from "carbon-components-svelte";

  const invoices = Array.from({ length: 5000 }, (_, i) => ({
    id: i,
    name: `INV-2026-${String(i + 1).padStart(5, "0")}`,
    status: i % 700 === 699 ? "Overdue" : "Paid",
  }));

  let list;
  let current = -1;

  function goToNextOverdue() {
    const isOverdue = ({ id, status }) => id > current && status === "Overdue";
    const next = invoices.find(isOverdue) ?? invoices[699];
    current = next.id;
    list.scrollToIndex(current, { block: "center" });
  }
</script>

<Stack gap={5}>
  <Button size="small" on:click={goToNextOverdue}>Next overdue</Button>
  <VirtualList
    bind:this={list}
    labelText="Invoices"
    items={invoices}
    itemHeight={40}
    containerHeight={240}
    let:item
    let:index
  >
    <Box
      display="flex"
      align="center"
      justify="space-between"
      height="40px"
      paddingX={5}
      border="subtle"
      borderSide="bottom"
      fill={index === current ? "layer-accent" : undefined}
    >
      <span>{item.name}</span>
      <span>{item.status}</span>
    </Box>
  </VirtualList>
</Stack>
