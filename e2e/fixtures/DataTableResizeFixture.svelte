<script lang="ts">
  import { DataTable } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const grouped = params.has("groups");

  const rows = [
    ["PO-48213", "Halden Components", "Data center refresh", "Approved", 18400],
    ["PO-48212", "Meridian Freight", "Inbound shipping", "Draft", 5200],
    ["PO-48211", "Kestrel Data Centers", "Colocation, Oslo", "Approved", 42100],
    ["PO-48210", "Orsa Cabling", "Office move", "Delivered", 2900],
    ["PO-48209", "Lindqvist Power", "Backup generators", "Delivered", 27300],
  ].map(([id, supplier, project, status, amount]) => ({
    id: String(id),
    supplier,
    project,
    status,
    amount: Number(amount),
  }));

  let columnWidths: Record<string, number> = params.has("saved")
    ? { id: 120, supplier: 240, project: 200, status: 120, amount: 140 }
    : {};
  let headerClicks = 0;
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  <DataTable
    title="Purchase orders"
    resizable
    sortable
    headers={[
      { key: "id", value: "Order", minWidth: "96px" },
      {
        key: "supplier",
        value: "Supplier",
        group: grouped ? "What" : undefined,
      },
      { key: "project", value: "Project", group: grouped ? "What" : undefined },
      { key: "status", value: "Status", columnResizable: false },
      {
        key: "amount",
        value: "Amount, USD",
        columnAlign: "end",
        priority: params.has("priority") ? 1 : undefined,
        display: (amount) => amount?.toLocaleString("en-US"),
      },
    ]}
    {rows}
    size={(params.get("size") ??
      undefined) as ComponentProps<DataTable>["size"]}
    batchSelection={params.has("batch")}
    expandable={params.has("batch")}
    stickyHeader={params.get("sticky") === "page"
      ? "page"
      : params.has("sticky")}
    virtualize={params.has("virtual") ? { containerHeight: 200 } : undefined}
    bind:columnWidths
    on:click:header={() => {
      headerClicks += 1;
    }}
  >
    <svelte:fragment slot="expandedRow" let:row>{row.project}</svelte:fragment>
  </DataTable>
  <output hidden>{headerClicks}</output>
</main>
