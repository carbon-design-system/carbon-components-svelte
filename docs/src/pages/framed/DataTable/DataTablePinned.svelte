<script>
  import {
    DataTable,
    OverflowMenu,
    OverflowMenuItem,
  } from "carbon-components-svelte";

  const headers = [
    { key: "id", value: "Order", width: "8rem", columnPinned: "start" },
    { key: "supplier", value: "Supplier", width: "13rem" },
    { key: "project", value: "Project", width: "13rem" },
    { key: "owner", value: "Owner", width: "10rem" },
    { key: "ordered", value: "Ordered", width: "10rem" },
    { key: "status", value: "Status", width: "9rem" },
    {
      key: "amount",
      value: "Amount, USD",
      width: "9rem",
      columnAlign: "end",
      display: (amount) => amount.toLocaleString("en-US"),
    },
    {
      key: "actions",
      value: "Actions",
      empty: true,
      columnMenu: true,
      width: "4.5rem",
      columnPinned: "end",
    },
  ];
  const rows = [
    ["PO-48213", "Halden Components", "Data center refresh", "Ana Silva"],
    ["PO-48212", "Meridian Freight", "Inbound shipping", "Kofi Mensah"],
    ["PO-48211", "Kestrel Data Centers", "Colocation, Oslo", "Mei Tan"],
    ["PO-48210", "Orsa Cabling", "Office move", "Priya Rao"],
    ["PO-48209", "Lindqvist Power", "Backup generators", "Yusuf Demir"],
  ].map(([id, supplier, project, owner], i) => ({
    id,
    supplier,
    project,
    owner,
    ordered: `${18 - i} Dec 2026`,
    status: i % 2 ? "Draft" : "Approved",
    amount: 18400 - i * 2900,
  }));
</script>

<DataTable title="Purchase orders" batchSelection fixedLayout {headers} {rows}>
  <svelte:fragment slot="cell" let:cell let:row>
    {#if cell.key === "actions"}
      <OverflowMenu flipped iconDescription="Actions for {row.id}">
        <OverflowMenuItem text="Edit" />
        <OverflowMenuItem danger text="Delete" />
      </OverflowMenu>
    {:else}
      {cell.display ? cell.display(cell.value, row) : cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
