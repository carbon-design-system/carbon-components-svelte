<script>
  import { DataGrid, DataGridSummary } from "carbon-components-svelte";

  const dollars = (value) =>
    value.toLocaleString("en-US", { style: "currency", currency: "USD" });

  /** @type {import("carbon-components-svelte/src/DataGrid/DataGrid.svelte").DataGridColumn[]} */
  const columns = [
    { key: "date", title: "Date", width: 128 },
    { key: "account", title: "Account", width: 176, grow: true },
    { key: "charged", title: "Charged", columnAlign: "end", format: dollars },
    { key: "refunded", title: "Refunded", columnAlign: "end", format: dollars },
    {
      key: "margin",
      title: "Margin",
      width: 104,
      columnAlign: "end",
      format: (value) => `${value.toFixed(1)}%`,
      // A sum of percentages means nothing.
      summary: ["average"],
    },
  ];

  const rows = [
    {
      date: "Mar 3, 2026",
      account: "Northwind",
      charged: 1284.5,
      refunded: 0,
      margin: 42.1,
    },
    {
      date: "Mar 3, 2026",
      account: "Fabrikam",
      charged: 412,
      refunded: 36.4,
      margin: 31.8,
    },
    {
      date: "Mar 4, 2026",
      account: "Contoso",
      charged: 2210.75,
      refunded: 0,
      margin: 45.6,
    },
    {
      date: "Mar 4, 2026",
      account: "Adatum",
      charged: 98.2,
      refunded: 98.2,
      margin: 0,
    },
    {
      date: "Mar 5, 2026",
      account: "Litware",
      charged: 730,
      refunded: 0,
      margin: 38.9,
    },
    {
      date: "Mar 6, 2026",
      account: "Proseware",
      charged: 1546.3,
      refunded: 120,
      margin: 40.2,
    },
  ];

  let activeCell = { row: 1, column: 2 };
  let selection = { startRow: 1, startColumn: 2, endRow: 4, endColumn: 3 };
</script>

<DataGrid
  labelText="Charges, March 2026"
  {columns}
  {rows}
  bind:activeCell
  bind:selection
/>
<DataGridSummary {columns} {rows} {selection} />
