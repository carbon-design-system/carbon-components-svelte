<script lang="ts">
  import { DataTable } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  // Groups, unsaved edits, pins, row order, widths and loading in one table.
  const params = new URLSearchParams(location.search);

  const SERVICES = [
    ["payments", "Payments", "Wave 1", "Ana Silva", "Frankfurt", 90, 18400],
    ["ledger", "Ledger writer", "Wave 1", "Kofi Mensah", "Frankfurt", 30, 5200],
    ["identity", "Identity", "Wave 1", "Mei Tan", "Dublin", 45, 42100],
    ["search", "Search index", "Wave 2", "Priya Rao", "Oslo", 60, 2900],
    ["media", "Media storage", "Wave 2", "Yusuf Demir", "Oslo", 20, 27300],
    ["reports", "Reports", "Wave 3", "Ana Silva", "Dublin", 15, 1200],
  ] as const;
  const rows = SERVICES.map(
    ([id, name, wave, owner, region, minutes, cost]) => ({
      id: id as string,
      name: name as string,
      wave: wave as string,
      owner: owner as string,
      region: region as string,
      minutes: minutes as number,
      cost: cost as number,
      reason: "",
    }),
  );
  type Row = (typeof rows)[number];

  const headers: ComponentProps<DataTable<Row>>["headers"] = [
    {
      key: "name",
      value: "Service",
      width: "12rem",
      columnPinned: params.has("unpinned") ? undefined : "start",
    },
    { key: "owner", value: "Owner", width: "10rem" },
    { key: "region", value: "Region", width: "9rem" },
    {
      key: "cost",
      value: "Cost, USD",
      width: "9rem",
      kind: "number",
      summary: "sum",
    },
    { key: "reason", value: "Reason", width: "16rem", editable: "text" },
    {
      key: "minutes",
      value: "Downtime, minutes",
      width: "9rem",
      kind: "number",
      editable: "number",
      summary: "sum",
      columnPinned: params.has("unpinned") ? undefined : "end",
    },
  ];

  let changes: ComponentProps<DataTable<Row>>["changes"] = params.has("changes")
    ? { payments: { minutes: 180 } }
    : {};
  let editingRowId = params.get("editing");
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  <DataTable
    title={params.has("ungrouped") ? "" : "Migration plan"}
    size={(params.get("size") ?? undefined) as "compact" | undefined}
    {headers}
    {rows}
    groupBy={params.has("ungrouped") ? undefined : "wave"}
    sortable
    resizable
    reorderable
    batchSelection
    fixedLayout={params.has("fixed")}
    loading={params.has("loading")}
    validateRow={(row) =>
      row.minutes > 120 && !row.reason
        ? { reason: params.get("message") ?? "Over 120 minutes, say why" }
        : {}}
    bind:changes
    bind:editingRowId
    on:row:move={() => {}}
  />
</main>
