<script lang="ts">
  import {
    DataTable,
    OverflowMenu,
    OverflowMenuItem,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const grouped = params.has("columnGroups");
  const width = params.has("auto")
    ? () => undefined
    : (rem: number) => `${rem}rem`;

  const SUPPLIERS = [
    ["Halden Components", "Ana Silva", "Munich", "Approved", 18400],
    ["Meridian Freight", "Kofi Mensah", "Rotterdam", "Draft", 5200],
    ["Kestrel Data Centers", "Mei Tan", "Oslo", "Approved", 42100],
    ["Orsa Cabling", "Priya Rao", "Dublin", "Delivered", 2900],
    ["Lindqvist Power", "Yusuf Demir", "Malmö", "Delivered", 27300],
  ] as const;

  const rows = Array.from(
    { length: Number(params.get("rows") ?? 5) },
    (_, i) => {
      const [supplier, owner, site, status, amount] =
        SUPPLIERS[i % SUPPLIERS.length];
      return {
        id: `PO-${48213 - i}`,
        supplier,
        owner,
        site,
        status,
        ordered: "18 Dec 2026",
        amount,
      };
    },
  );
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  <DataTable
    title="Purchase orders"
    sortable
    resizable={params.has("resizable")}
    reorderable={params.has("reorderable")}
    fixedLayout={!params.has("auto")}
    headers={[
      {
        key: "owner",
        value: "Owner",
        width: width(12),
        group: grouped ? "Who" : undefined,
      },
      {
        key: "id",
        value: "Order",
        width: width(8),
        columnPinned: "start",
      },
      {
        key: "supplier",
        value: "Supplier",
        width: width(12),
        columnPinned: "start",
        group: grouped ? "Who" : undefined,
      },
      { key: "site", value: "Site", width: width(12) },
      { key: "status", value: "Status", width: width(12) },
      { key: "ordered", value: "Ordered", width: width(12) },
      {
        key: "amount",
        value: "Amount, USD",
        width: width(9),
        columnAlign: "end",
        columnPinned: params.has("amount") ? "end" : undefined,
        display: (amount) => amount?.toLocaleString("en-US"),
        summary: "sum",
      },
      {
        key: "actions",
        value: "Actions",
        empty: true,
        columnMenu: true,
        width: "4.5rem",
        columnPinned: "end",
      },
    ]}
    {rows}
    size={(params.get("size") ??
      undefined) as ComponentProps<DataTable>["size"]}
    zebra={params.has("zebra")}
    batchSelection={params.has("batch")}
    selectedRowIds={params.has("batch") ? ["PO-48212"] : []}
    expandable={params.has("expandable")}
    groupBy={params.has("groups") ? "status" : undefined}
    stickyHeader={params.get("sticky") === "page"
      ? "page"
      : params.has("sticky")}
    virtualize={params.has("virtual") ? { containerHeight: 300 } : undefined}
  >
    <svelte:fragment slot="cell" let:cell let:row>
      {#if cell.key === "actions"}
        <OverflowMenu flipped iconDescription="Actions for {row.id}">
          <OverflowMenuItem text="Edit" />
          <OverflowMenuItem danger text="Delete" />
        </OverflowMenu>
      {:else if cell.key === "site"}
        <a href="#{row.site}">{row.site}</a>
      {:else}
        {cell.display ? cell.display(cell.value, row) : cell.value}
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="expandedRow" let:row
      >Ordered by {row.owner}</svelte:fragment
    >
  </DataTable>
</main>
