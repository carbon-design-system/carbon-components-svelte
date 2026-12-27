<script>
  import { DataGrid } from "carbon-components-svelte";

  const dollars = (value) => `$${value.toLocaleString("en-US")}`;

  const amount = /** @type {const} */ ({
    width: 120,
    columnAlign: "end",
    format: dollars,
    sortable: true,
  });

  /** @type {import("carbon-components-svelte/src/DataGrid/DataGrid.svelte").DataGridColumn[]} */
  const columns = [
    { key: "team", title: "Team", width: 160, sortable: true },
    ...["Q1", "Q2", "Q3"].flatMap((group) => [
      { key: `${group}-plan`, title: "Plan", group, ...amount },
      { key: `${group}-actual`, title: "Actual", group, ...amount },
    ]),
  ];

  const teams = [
    {
      team: "Commerce",
      "Q1-plan": 12600,
      "Q1-actual": 12650,
      "Q2-plan": 14100,
      "Q2-actual": 14200,
      "Q3-plan": 14800,
      "Q3-actual": 15120,
    },
    {
      team: "Discovery",
      "Q1-plan": 8700,
      "Q1-actual": 8450,
      "Q2-plan": 9200,
      "Q2-actual": 9350,
      "Q3-plan": 9500,
      "Q3-actual": 9410,
    },
    {
      team: "Fulfillment",
      "Q1-plan": 6000,
      "Q1-actual": 6050,
      "Q2-plan": 6300,
      "Q2-actual": 6450,
      "Q3-plan": 6600,
      "Q3-actual": 6380,
    },
    {
      team: "Payments",
      "Q1-plan": 15500,
      "Q1-actual": 15650,
      "Q2-plan": 16200,
      "Q2-actual": 16450,
      "Q3-plan": 16900,
      "Q3-actual": 17240,
    },
    {
      team: "Platform",
      "Q1-plan": 22400,
      "Q1-actual": 22300,
      "Q2-plan": 23100,
      "Q2-actual": 23550,
      "Q3-plan": 24000,
      "Q3-actual": 23890,
    },
  ];

  let sortKey = "Q1-actual";
  let sortDirection = "descending";

  $: rows =
    sortDirection === "none"
      ? teams
      : [...teams].sort((a, b) => {
          const [x, y] = [a[sortKey], b[sortKey]];
          const order =
            typeof x === "number" ? x - y : x.localeCompare(y, "en-US");
          return sortDirection === "ascending" ? order : -order;
        });
</script>

<DataGrid
  labelText="Budget by team and quarter"
  frozenColumns={1}
  {columns}
  {rows}
  bind:sortKey
  bind:sortDirection
/>
