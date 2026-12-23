<script>
  import {
    DataTable,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const rows = [
    { region: "Americas", name: "Sales, US", plan: 4820, actual: 4975 },
    { region: "Americas", name: "Support, Canada", plan: 1260, actual: 1190 },
    { region: "Americas", name: "Marketing, Brazil", plan: 940, actual: 1015 },
    { region: "EMEA", name: "Sales, Germany", plan: 3110, actual: 3020 },
    { region: "EMEA", name: "Research, Ireland", plan: 2480, actual: 2655 },
    { region: "Asia Pacific", name: "Sales, Japan", plan: 2875, actual: 2790 },
    {
      region: "Asia Pacific",
      name: "Support, India",
      plan: 1530,
      actual: 1610,
    },
  ].map((row) => ({ ...row, id: row.name, change: change([row]) }));

  let collapsedGroups = ["Asia Pacific"];

  function change(rows) {
    const total = (key) => rows.reduce((sum, row) => sum + row[key], 0);
    return total("actual") / total("plan") - 1;
  }

  const money = (value) => value.toLocaleString("en-US");
  const percent = (value) =>
    value.toLocaleString("en-US", {
      style: "percent",
      minimumFractionDigits: 1,
      signDisplay: "exceptZero",
    });

  const headers = [
    { key: "name", value: "Cost center" },
    {
      key: "plan",
      value: "Year plan",
      columnAlign: "end",
      display: money,
      summary: "sum",
    },
    {
      key: "actual",
      value: "Forecast",
      columnAlign: "end",
      display: money,
      summary: "sum",
    },
    {
      key: "change",
      value: "Change",
      columnAlign: "end",
      display: percent,
      summary: change,
    },
  ];
</script>

<DataTable sortable groupBy="region" bind:collapsedGroups {headers} {rows}>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch
        persistent
        placeholder="Find a cost center"
        shouldFilterRows
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
