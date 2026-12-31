<script>
  import {
    DataTable,
    Splitter,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const banks = ["Northreach", "Lakeland", "Southshore", "Westmarch"];
  const rows = Array.from({ length: 2_000 }, (_, i) => ({
    id: `PO-${48_000 + i}`,
    bank: banks[i % banks.length],
    status: i % 7 === 0 ? "Waiting" : "Sent",
  }));
</script>

<div style="block-size: 30rem">
  <Splitter
    orientation="vertical"
    size={70}
    min={30}
    separatorLabel="Resize the table"
  >
    <DataTable
      slot="start"
      fill
      virtualize
      stickyHeader
      size="short"
      title="Payments"
      headers={[
        { key: "id", value: "Payment" },
        { key: "bank", value: "Bank" },
        { key: "status", value: "Status" },
      ]}
      {rows}
    >
      <Toolbar size="sm">
        <ToolbarContent>
          <ToolbarSearch persistent shouldFilterRows />
        </ToolbarContent>
      </Toolbar>
    </DataTable>
    <p slot="end" style="padding: 1rem">Drag the line above.</p>
  </Splitter>
</div>
