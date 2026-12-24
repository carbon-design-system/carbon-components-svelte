<script>
  import {
    DataTable,
    Figure,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const headers = [
    { key: "node", value: "Node" },
    { key: "region", value: "Region" },
    { key: "peak", value: "Peak memory" },
  ];
  const rows = [
    {
      id: "fra-03",
      node: "worker-fra-03",
      region: "Frankfurt",
      peak: "7.6 GiB",
    },
    {
      id: "fra-07",
      node: "worker-fra-07",
      region: "Frankfurt",
      peak: "7.4 GiB",
    },
    {
      id: "ams-01",
      node: "worker-ams-01",
      region: "Amsterdam",
      peak: "5.9 GiB",
    },
    {
      id: "ams-04",
      node: "worker-ams-04",
      region: "Amsterdam",
      peak: "5.7 GiB",
    },
    { id: "dub-02", node: "worker-dub-02", region: "Dublin", peak: "4.8 GiB" },
    { id: "dub-05", node: "worker-dub-05", region: "Dublin", peak: "4.6 GiB" },
  ];
  const csv = [
    headers.map((header) => header.value),
    ...rows.map((row) => headers.map((header) => row[header.key])),
  ]
    .map((cells) => cells.join(","))
    .join("\n");
</script>

<Figure
  titleText="Highest memory in 7 days"
  descriptionText="Top 3 of 6 nodes"
  expandedDescriptionText="All 6 nodes"
  copyText={csv}
>
  <DataTable size="short" {headers} rows={rows.slice(0, 3)} />
  <DataTable slot="expanded" sortable {headers} {rows}>
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows placeholder="Search nodes" />
      </ToolbarContent>
    </Toolbar>
  </DataTable>
</Figure>
