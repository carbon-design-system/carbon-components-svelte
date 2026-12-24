<script lang="ts">
  import {
    DataTable,
    Toolbar,
    ToolbarColumnSettings,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const extra = Number(params.get("extra") ?? 0);

  let headers = [
    { key: "id", value: "Order", width: "8rem", columnPinned: "start" },
    { key: "supplier", value: "Supplier", width: "12rem" },
    { key: "project", value: "Project", width: "12rem" },
    { key: "owner", value: "Owner", width: "10rem" },
    { key: "site", value: "Site", width: "10rem" },
    { key: "ordered", value: "Ordered", width: "10rem", columnHidden: true },
    { key: "status", value: "Status", width: "9rem" },
    {
      key: "amount",
      value: "Amount approved for the current financial year, in USD",
      width: "9rem",
      columnPinned: "end",
    },
    ...Array.from({ length: extra }, (_, i) => ({
      key: `extra-${i}`,
      value: `Field ${i + 1}`,
      width: "8rem",
    })),
  ].map((header) =>
    params.has("unpinned") ? { ...header, columnPinned: undefined } : header,
  ) as unknown as ComponentProps<DataTable>["headers"];

  const rows = [
    ["Halden Components", "Data center refresh", "Ana Silva", "Munich"],
    ["Meridian Freight", "Inbound shipping", "Kofi Mensah", "Rotterdam"],
    ["Kestrel Data Centers", "Colocation", "Mei Tan", "Oslo"],
    ["Orsa Cabling", "Office move", "Priya Rao", "Dublin"],
  ].map(([supplier, project, owner, site], i) => ({
    id: `PO-${48213 - i}`,
    supplier,
    project,
    owner,
    site,
    ordered: "18 Dec 2026",
    status: "Approved",
    amount: 18400,
  }));
</script>

<main dir={params.has("rtl") ? "rtl" : undefined} style="min-height: 40rem">
  <DataTable
    title="Purchase orders"
    fixedLayout
    resizable={params.has("resizable")}
    batchSelection={params.has("batch")}
    stickyHeader={params.has("sticky")}
    {headers}
    {rows}
  >
    <Toolbar size={params.has("sm") ? "sm" : undefined}>
      <ToolbarContent>
        <ToolbarSearch />
        <ToolbarColumnSettings bind:headers lockedKeys={["id"]} />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</main>
