<script>
  import {
    DataTable,
    TableColumnMenu,
    Toolbar,
    ToolbarColumnVisibility,
    ToolbarContent,
  } from "carbon-components-svelte";

  const rows = [
    { name: "Sales, US", region: "Americas", plan: 4820, actual: 4975 },
    { name: "Sales, Germany", region: "EMEA", plan: 3110, actual: 3020 },
    { name: "Support, Canada", region: "Americas", plan: 1260, actual: 1190 },
    { name: "Research, Ireland", region: "EMEA", plan: 2480, actual: 2655 },
    { name: "Sales, Japan", region: "Asia Pacific", plan: 2875, actual: 2790 },
  ].map((row) => ({ ...row, id: row.name }));

  const money = (value) => value.toLocaleString("en-US");

  let headers = [
    { key: "name", value: "Cost center" },
    { key: "region", value: "Region" },
    { key: "plan", value: "Q3 plan", columnAlign: "end", display: money },
    { key: "actual", value: "Q3 actual", columnAlign: "end", display: money },
  ];
  let groupBy;
</script>

<DataTable
  title="Cost centers"
  description="Budget 2026, thousands of US dollars"
  sortable
  resizable
  {headers}
  {rows}
  {groupBy}
>
  <Toolbar>
    <ToolbarContent>
      <ToolbarColumnVisibility bind:headers />
    </ToolbarContent>
  </Toolbar>
  <svelte:fragment slot="headerMenu" let:header>
    <TableColumnMenu
      {header}
      groupable={header.key === "region"}
      pinnable
      movable
      bind:headers
      bind:groupBy
    />
  </svelte:fragment>
</DataTable>
