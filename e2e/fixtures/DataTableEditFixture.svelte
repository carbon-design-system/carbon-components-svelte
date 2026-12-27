<script lang="ts">
  import { Button, DataTable, Dropdown } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);

  type Center = {
    id: string;
    name: string;
    actual: number;
    plan: number;
    forecast: number | null;
    status: string;
    reason: string;
  };

  const rows: Center[] = [
    ["compute", "Cloud compute", 1184, 1210, 1236, "Draft", ""],
    ["storage", "Object storage", 402, 415, 415, "Draft", ""],
    ["network", "Network and CDN", 268, 260, 255, "In review", ""],
    ["support", "Support tooling", 96, 100, 104, "Draft", ""],
    ["training", "Model training", 611, 640, 643, "Draft", ""],
  ].map(([id, name, actual, plan, forecast, status, reason]) => ({
    id,
    name,
    actual,
    plan,
    forecast,
    status,
    reason,
  })) as Center[];

  const headers: ComponentProps<DataTable<Center>>["headers"] = [
    { key: "name", value: "Cost center", minWidth: "9rem" },
    { key: "actual", value: "Q3 actual", kind: "number" },
    { key: "plan", value: "Q4 plan", kind: "number" },
    {
      key: "forecast",
      value: "Q4 forecast",
      kind: "number",
      editable: "number",
    },
    {
      key: "difference",
      value: "Difference",
      kind: "number",
      format: { signDisplay: "exceptZero" },
      sort: false,
      display: (_, row) => {
        const difference = (row.forecast ?? 0) - row.plan;
        return difference > 0 ? `+${difference}` : `${difference}`;
      },
    },
    ...(params.has("status")
      ? [{ key: "status", value: "Status", editable: true, width: "10rem" }]
      : []),
    {
      key: "reason",
      value: "Reason",
      editable: "text",
      width: "18rem",
      columnPinned: params.has("pinned") ? "end" : undefined,
    },
  ] as ComponentProps<DataTable<Center>>["headers"];

  function validateRow(row: Center) {
    if (row.forecast === null) return { forecast: "Enter a forecast" };
    const forecast = row.id === theirs && {
      warn: "Kofi Mensah changed this to 1,250. Keep yours, or undo",
    };
    const over = Math.round((100 * (row.forecast - row.plan)) / row.plan);
    return Math.abs(over) > 10 && !row.reason
      ? { forecast, reason: `Say why the forecast is ${over}% over the plan` }
      : { forecast };
  }

  const CHANGES = {
    changed: {
      compute: { forecast: 1310, reason: "Training moved to larger machines" },
      support: { forecast: 98 },
    },
    invalid: { compute: { forecast: 1410 }, support: { forecast: 98 } },
  };
  const theirs = params.get("theirs");
  const start = params.get("changes") as keyof typeof CHANGES | null;
  let changes: Record<string, Record<string, unknown>> = start
    ? CHANGES[start]
    : {};
  let editingRowId = params.get("editing");
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  <DataTable
    sortable
    {headers}
    {rows}
    size={(params.get("size") ??
      undefined) as ComponentProps<DataTable>["size"]}
    zebra={params.has("zebra")}
    rowHeader={params.has("rowheader") ? "name" : undefined}
    batchSelection={params.has("selected")}
    selectedRowIds={params.get("selected")?.split(",") ?? []}
    expandable={params.has("expandable")}
    expandedRowIds={params.get("expandable")?.split(",") ?? []}
    nonEditableRowIds={["network"]}
    {validateRow}
    bind:changes
    bind:editingRowId
  >
    <svelte:fragment
      slot="editCell"
      let:cell
      let:size
      let:labelText
      let:invalid
      let:set
    >
      {#if cell.key === "status"}
        <Dropdown
          hideLabel
          {labelText}
          {size}
          {invalid}
          selectedId={cell.value}
          items={["Draft", "In review", "Approved"].map((text) => ({
            id: text,
            text,
          }))}
          on:select={({ detail }) => set(detail.selectedId)}
        />
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="expandedRow" let:row>
      {row.name} is owned by the platform team.
    </svelte:fragment>
  </DataTable>
  <Button size="field">Save forecast</Button>
</main>
