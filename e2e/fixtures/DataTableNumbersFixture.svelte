<script lang="ts">
  import { DataTable, TableColumnMenu } from "carbon-components-svelte";

  const headers = [
    { key: "line", value: "السطر" },
    { key: "last", value: "2024", kind: "number" },
    { key: "now", value: "2026", kind: "number" },
    {
      key: "change",
      value: "التغير",
      kind: "number",
      format: { style: "percent", signDisplay: "exceptZero" },
    },
  ] as const;
  const rows = [
    { id: "revenue", line: "الإيرادات", last: 14968, now: 17103, change: 0.14 },
    {
      id: "pretax",
      line: "الدخل قبل الضريبة",
      last: "−802",
      now: -2497,
      change: -0.32,
    },
    { id: "tax", line: "الضريبة", last: null, now: 319, change: null },
  ];
</script>

{#each ["rtl", "ltr"] as const as dir (dir)}
  <div {dir} style="max-width: 640px">
    <DataTable data-testid="{dir}-plain" locale="en-US" {headers} {rows} />
    <DataTable
      data-testid="{dir}-sortable"
      sortable
      sortKey="now"
      sortDirection="descending"
      locale="en-US"
      {headers}
      {rows}
    />
    <DataTable
      data-testid="{dir}-sticky"
      stickyHeader
      locale="en-US"
      {headers}
      {rows}
    />
    <DataTable
      data-testid="{dir}-menu"
      sortable
      locale="en-US"
      {headers}
      {rows}
    >
      <svelte:fragment slot="headerMenu" let:header>
        <TableColumnMenu {header} />
      </svelte:fragment>
    </DataTable>
  </div>
{/each}
