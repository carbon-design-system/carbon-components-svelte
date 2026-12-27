<script>
  import {
    Button,
    DataTable,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Cost center" },
    { key: "plan", value: "Q4 plan", kind: "number" },
    {
      key: "forecast",
      value: "Q4 forecast",
      kind: "number",
      editable: "number",
    },
    { key: "reason", value: "Reason", editable: "text", width: "18rem" },
  ];

  let rows = [
    { id: "compute", name: "Compute", plan: 1210, forecast: 1236, reason: "" },
    { id: "storage", name: "Storage", plan: 415, forecast: 415, reason: "" },
    { id: "network", name: "Network", plan: 260, forecast: 255, reason: "" },
    { id: "support", name: "Support", plan: 100, forecast: 104, reason: "" },
  ];
  /** @type {Record<string, Record<string, unknown>>} */
  let changes = { support: { forecast: 98 } };

  $: count = Object.keys(changes).length;
  $: canSave =
    count > 0 &&
    rows.every(
      (row) =>
        !changes[row.id] ||
        Object.keys(validateRow({ ...row, ...changes[row.id] })).length === 0,
    );

  function validateRow(row) {
    if (row.forecast === null) return { forecast: "Enter a forecast" };
    if (row.forecast > row.plan * 1.1 && !row.reason) {
      return { reason: "Say why the forecast is over the plan" };
    }
    return {};
  }

  function save() {
    rows = rows.map((row) => ({ ...row, ...changes[row.id] }));
    changes = {};
  }
</script>

<DataTable
  sortable
  title="Q4 forecast"
  description="Thousands of US dollars"
  {headers}
  {rows}
  {validateRow}
  bind:changes
>
  <Toolbar>
    <ToolbarContent>
      <Button
        kind="ghost"
        disabled={count === 0}
        on:click={() => {
          changes = {};
        }}>Discard</Button
      >
      <Button disabled={!canSave} on:click={save}>
        {count === 0 ? "Save" : `Save ${count} ${count === 1 ? "row" : "rows"}`}
      </Button>
    </ToolbarContent>
  </Toolbar>
</DataTable>
