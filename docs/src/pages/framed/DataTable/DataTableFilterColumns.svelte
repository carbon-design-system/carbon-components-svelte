<script>
  import {
    DataTable,
    MultiSelect,
    NumberInput,
    Stack,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "id", value: "Order" },
    { key: "supplier", value: "Supplier" },
    { key: "status", value: "Status" },
    {
      key: "amount",
      value: "Amount, USD",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
  ];
  const rows = [
    ["PO-48213", "Halden Components", "Approved", 18400],
    ["PO-48212", "Meridian Freight", "Draft", 5200],
    ["PO-48211", "Kestrel Data Centers", "Approved", 42100],
    ["PO-48210", "Orsa Cabling", "Delivered", 2900],
    ["PO-48209", "Lindqvist Power", "Delivered", 27300],
    ["PO-48208", "Kestrel Data Centers", "Draft", 36800],
  ].map(([id, supplier, status, amount]) => ({ id, supplier, status, amount }));

  let statuses = ["Approved", "Delivered"];
  let least = 10000;

  /** @type {import("carbon-components-svelte/src/DataTable/DataTable.svelte").DataTableFilter[]} */
  let filters;
  $: filters = [
    { key: "status", op: "eq", values: statuses },
    { key: "amount", op: "gte", values: [least ?? 0] },
  ];
</script>

<Stack gap={5}>
  <Stack orientation="horizontal" gap={5}>
    <MultiSelect
      labelText="Status"
      label="Statuses"
      items={["Approved", "Delivered", "Draft"].map((id) => ({ id, text: id }))}
      bind:selectedIds={statuses}
    />
    <NumberInput
      labelText="Amount from, USD"
      step={5000}
      min={0}
      bind:value={least}
    />
  </Stack>
  <DataTable title="Purchase orders" {headers} {rows} {filters}>
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch
          persistent
          shouldFilterRows
          placeholder="Find an order"
        />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</Stack>
