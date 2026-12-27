<script>
  import {
    applyDataGridChange,
    Button,
    DataGrid,
    Stack,
  } from "carbon-components-svelte";

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

  /** Takes "$1,200" and "1200". `NaN` for any other text keeps the cell open. */
  const parseDollars = (text) =>
    text.trim() === "" ? null : Number(text.replace(/[$,\s]/g, ""));

  const columns = [
    { key: "team", title: "Team", width: 160 },
    ...months.map((month) => ({
      key: month,
      title: month,
      width: 104,
      columnAlign: "end",
      // January is closed.
      editable: month !== "Jan",
      parse: parseDollars,
      format: (value) =>
        value === null ? "" : `$${value.toLocaleString("en-US")}`,
    })),
  ];

  let rows = [
    {
      team: "Commerce",
      Jan: 4200,
      Feb: 4350,
      Mar: 4100,
      Apr: 4600,
      May: 4700,
      Jun: 4900,
    },
    {
      team: "Discovery",
      Jan: 2800,
      Feb: 2750,
      Mar: 2900,
      Apr: 3100,
      May: 3050,
      Jun: 3200,
    },
    {
      team: "Fulfillment",
      Jan: 1900,
      Feb: 2100,
      Mar: 2050,
      Apr: 2000,
      May: 2150,
      Jun: 2300,
    },
    {
      team: "Payments",
      Jan: 5100,
      Feb: 5200,
      Mar: 5350,
      Apr: 5300,
      May: 5500,
      Jun: 5650,
    },
    {
      team: "Platform",
      Jan: 7400,
      Feb: 7300,
      Mar: 7600,
      Apr: 7800,
      May: 7750,
      Jun: 8000,
    },
  ];

  let undoStack = [];

  $: total = {
    team: "Total",
    ...Object.fromEntries(
      months.map((month) => [
        month,
        rows.reduce((sum, row) => sum + (row[month] ?? 0), 0),
      ]),
    ),
  };

  function handleChange({ detail }) {
    undoStack = [...undoStack, detail.changes];
    rows = applyDataGridChange(rows, detail);
  }

  function undo() {
    const changes = undoStack[undoStack.length - 1].map((change) => ({
      ...change,
      value: change.previous,
    }));
    undoStack = undoStack.slice(0, -1);
    rows = applyDataGridChange(rows, { changes });
  }
</script>

<Stack gap={5}>
  <DataGrid
    labelText="Budget by team"
    invalidText="Enter an amount in dollars"
    frozenColumns={1}
    footerRow={total}
    {columns}
    {rows}
    on:change={handleChange}
  />
  <div>
    <Button
      size="small"
      kind="tertiary"
      disabled={undoStack.length === 0}
      on:click={undo}
    >
      Undo
    </Button>
  </div>
</Stack>
