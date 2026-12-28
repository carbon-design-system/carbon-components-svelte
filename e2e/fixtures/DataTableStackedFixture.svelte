<script lang="ts">
  import {
    DataTable,
    OverflowMenu,
    OverflowMenuItem,
    Pagination,
    Tag,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    ToolbarSortBy,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);

  type Order = {
    id: string;
    order: string;
    warehouse: string;
    supplier: string;
    total: number;
    due: string;
    status: string;
  };

  const headers: ComponentProps<DataTable<Order>>["headers"] = [
    { key: "order", value: "Order", columnPinned: has("pins") && "start" },
    { key: "warehouse", value: "Warehouse" },
    {
      key: "supplier",
      value: "Supplier",
      priority: has("priority") ? 1 : undefined,
      editable: has("edit") ? "text" : undefined,
    },
    {
      key: "total",
      value: "Total",
      kind: "number",
      format: { style: "currency", currency: "EUR" },
      summary: "sum",
      editable: has("edit") ? "number" : undefined,
    },
    { key: "due", value: "Due" },
    { key: "status", value: "Status" },
    { key: "menu", empty: true, columnMenu: true, value: "Actions" },
  ] as ComponentProps<DataTable<Order>>["headers"];

  let rows: Order[] = [
    [
      "Rotterdam",
      "Müller Metall GmbH und Co. KG",
      48_200,
      "Jan 14",
      "Approved",
    ],
    ["Hamburg", "Globex Tools", 12_640.5, "Jan 8", "In review"],
    ["Rotterdam", "Initech Paper", 3_180, "Jan 20", "Approved"],
    ["Gdańsk", "Müller Metall GmbH und Co. KG", 27_900, "Jan 11", "Rejected"],
  ].map(([warehouse, supplier, total, due, status], i) => ({
    id: `PO-${1041 + i}`,
    order: `PO-${1041 + i}`,
    warehouse,
    supplier,
    total,
    due,
    status,
  })) as Order[];
  if (has("empty")) rows = [];

  const TAGS = {
    Approved: "green",
    "In review": "blue",
    Rejected: "red",
  } as const;

  let selectedRowIds = has("batch") ? ["PO-1042"] : [];
  let expandedRowIds = has("expanded") ? ["PO-1041"] : [];
  let changes: Record<string, Partial<Order>> = has("edit")
    ? { "PO-1042": { total: 12_000 } }
    : {};
</script>

<main style:padding="1rem">
  <DataTable
    title="Purchase orders"
    description="Orders that wait for a delivery"
    stacked={!has("table")}
    sortable
    {headers}
    {rows}
    sortBy={[]}
    size={(params.get("size") ?? undefined) as "compact"}
    zebra={has("zebra")}
    loading={has("loading")}
    skeletonCount={3}
    batchSelection={has("batch")}
    radio={has("radio")}
    expandable={has("expanded")}
    batchExpansion={has("expanded")}
    reorderable={has("reorder")}
    resizable={has("resizable")}
    rowHeader={has("rowheader") ? "order" : undefined}
    stickyHeader={has("page") ? "page" : has("sticky")}
    groupBy={has("groups") ? "warehouse" : undefined}
    bind:selectedRowIds
    bind:expandedRowIds
    bind:changes
  >
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch
          persistent
          shouldFilterRows
          value={params.get("q") ?? ""}
        />
        <ToolbarSortBy />
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="cell" let:cell let:row let:text>
      {#if cell.key === "menu"}
        <OverflowMenu flipped iconDescription="Actions for {row.order}">
          <OverflowMenuItem text="Open" />
          <OverflowMenuItem danger text="Cancel order" />
        </OverflowMenu>
      {:else if cell.key === "status"}
        <Tag size="sm" type={TAGS[row.status as keyof typeof TAGS]}>{text}</Tag>
      {:else}
        {text}
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="expandedRow" let:row>
      Contact {row.supplier} before {row.due}.
    </svelte:fragment>
    <svelte:fragment slot="footerCell" let:header>
      {#if has("footer")}
        {#if header.key === "order"}Total{:else if header.key === "total"}€91,920.50{/if}
      {/if}
    </svelte:fragment>
  </DataTable>
  <Pagination totalItems={rows.length} pageSizes={[10]} />
</main>
