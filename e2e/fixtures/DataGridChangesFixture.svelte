<script>
  import { DataGrid, DataGridSummary } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  document.documentElement.dir = params.get("dir") ?? "ltr";

  const months = ["Jan", "Feb", "Mar", "Apr"];
  const teams = [
    "Commerce",
    "Discovery",
    "Fulfillment",
    "Payments",
    "Platform",
  ];
  const toText = (value) => value?.toLocaleString("en-US") ?? "";
  const columns = [
    { key: "team", title: "Team", width: 140, editable: true },
    ...months.map((month) => ({
      key: month,
      title: month,
      width: 104,
      columnAlign: "end",
      editable: true,
      parse: (text) => (text === "" ? null : Number(text)),
      format: toText,
    })),
  ];
  const rows = teams.map((team, row) => ({
    id: team,
    team,
    ...Object.fromEntries(
      months.map((month, index) => [month, 4200 + row * 900 + index * 150]),
    ),
  }));
  const start = {
    Commerce: { Feb: 4500 },
    Discovery: { team: "Discovery and search", Jan: 5400, Feb: null },
    Payments: { Mar: 7600 },
  };

  let changes = start;
  let selection = null;
  let activeCell = { row: 0, column: 0 };
</script>

<DataGrid
  labelText="Budget by team"
  frozenColumns={1}
  {columns}
  {rows}
  bind:changes
  bind:selection
  bind:activeCell
/>
<DataGridSummary {columns} {rows} {changes} {selection} />
<button type="button" on:click={() => (changes = {})}>Discard</button>
<output data-testid="changes">{JSON.stringify(changes)}</output>
