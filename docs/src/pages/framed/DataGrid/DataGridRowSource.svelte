<script>
  import {
    createRowSource,
    DataGrid,
    DataGridSummary,
  } from "carbon-components-svelte";

  const accounts = ["Cloud hosting", "Travel", "Payroll", "Software", "Office"];
  const teams = [
    "Commerce",
    "Discovery",
    "Fulfillment",
    "Payments",
    "Platform",
  ];

  /** @type {import("carbon-components-svelte/src/DataGrid/DataGrid.svelte").DataGridColumn[]} */
  const columns = [
    { key: "entry", title: "Entry", width: 120 },
    { key: "account", title: "Account", width: 160 },
    { key: "team", title: "Team", width: 160, grow: true },
    {
      key: "amount",
      title: "Amount",
      width: 136,
      columnAlign: "end",
      format: (value) =>
        value.toLocaleString("en-US", { style: "currency", currency: "USD" }),
    },
  ];

  /** Stands in for a request such as `/api/entries?start=0&end=50`. */
  function getEntries({ start, end }, { signal }) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        resolve({
          total: 128400,
          items: Array.from({ length: end - start }, (_, i) => ({
            entry: `JE-${100001 + start + i}`,
            account: accounts[((start + i) * 7) % 5],
            team: teams[((start + i) * 3) % 5],
            amount: 40 + (((start + i) * 7919) % 90000) / 100,
          })),
        });
      }, 600);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(signal.reason);
      });
    });
  }

  const source = createRowSource(getEntries, { total: 128400 });

  let selection = null;
</script>

<DataGrid
  labelText="Ledger entries"
  {columns}
  rows={$source.rows}
  totalRows={$source.total}
  rowsFailed={$source.failed}
  bind:selection
  on:rows:request={({ detail }) => source.request(detail)}
/>
<DataGridSummary
  {columns}
  rows={$source.rows}
  totalRows={$source.total}
  loading={$source.loading}
  {selection}
/>
