<script>
  import { DataTable, Figure } from "carbon-components-svelte";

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
  ];
</script>

<Figure
  titleText="Highest memory in 7 days"
  descriptionText="Top 3 of 12 nodes"
>
  <DataTable size="short" {headers} {rows} />
</Figure>
