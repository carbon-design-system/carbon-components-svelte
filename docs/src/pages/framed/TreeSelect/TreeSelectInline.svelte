<script>
  import {
    DataTable,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    TreeSelect,
  } from "carbon-components-svelte";

  const offices = [
    {
      id: "europe",
      text: "Europe",
      nodes: [
        { id: "berlin", text: "Berlin" },
        { id: "munich", text: "Munich" },
        { id: "paris", text: "Paris" },
      ],
    },
    {
      id: "north-america",
      text: "North America",
      nodes: [
        { id: "austin", text: "Austin" },
        { id: "toronto", text: "Toronto" },
      ],
    },
  ];
  const headers = [
    { key: "asset", value: "Asset" },
    { key: "officeName", value: "Office" },
    { key: "assigned", value: "Assigned to" },
  ];
  const assets = [
    {
      id: "a",
      asset: "ThinkPad X1",
      office: "berlin",
      officeName: "Berlin",
      assigned: "Lena Vogt",
    },
    {
      id: "b",
      asset: "Studio Display",
      office: "munich",
      officeName: "Munich",
      assigned: "Jonas Maier",
    },
    {
      id: "c",
      asset: "MacBook Pro 14",
      office: "paris",
      officeName: "Paris",
      assigned: "Claire Morel",
    },
    {
      id: "d",
      asset: "Label printer",
      office: "austin",
      officeName: "Austin",
      assigned: "Mailroom",
    },
    {
      id: "e",
      asset: "iPad Air",
      office: "toronto",
      officeName: "Toronto",
      assigned: "Front desk",
    },
  ];

  let checkedIds = ["europe", "berlin", "munich", "paris"];

  $: rows = assets.filter(
    ({ office }) => checkedIds.length === 0 || checkedIds.includes(office),
  );
</script>

<DataTable {headers} {rows}>
  <Toolbar>
    <ToolbarContent>
      <ToolbarSearch persistent shouldFilterRows />
      <TreeSelect
        type="inline"
        hideLabel
        labelText="Offices"
        label="All offices"
        nodes={offices}
        selectionMode="checkbox"
        bind:checkedIds
      />
    </ToolbarContent>
  </Toolbar>
</DataTable>
