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

  const digits = new URLSearchParams(location.search).has("digits");
  const dirs = ["rtl", "ltr"] as const;
  const locales = [
    { locale: "ar-EG", currency: "EGP" },
    { locale: "fa-IR", currency: "IRR" },
  ];
  const amounts = [
    { id: "a", amount: 48200, change: 0.0471 },
    { id: "b", amount: -9480.2, change: -0.118 },
    { id: "c", amount: 1111.11, change: 0 },
  ];
</script>

{#if digits}
  {#each dirs as dir (dir)}
    {#each locales as { locale, currency } (locale)}
      <div {dir} style="max-width: 640px">
        <DataTable
          data-testid="{dir}-{locale}"
          {locale}
          headers={[
            {
              key: "amount",
              value: currency,
              kind: "number",
              format: { minimumFractionDigits: 2 },
            },
            {
              key: "money",
              value: "Money",
              kind: "number",
              format: { style: "currency", currency, minimumFractionDigits: 2 },
            },
            {
              key: "change",
              value: "Change",
              kind: "number",
              format: {
                style: "percent",
                signDisplay: "exceptZero",
                minimumFractionDigits: 1,
              },
            },
          ]}
          rows={amounts.map((row) => ({ ...row, money: row.amount }))}
        />
      </div>
    {/each}
  {/each}
{/if}

{#each digits ? [] : dirs as dir (dir)}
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
