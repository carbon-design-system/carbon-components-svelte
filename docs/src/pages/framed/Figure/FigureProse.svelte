<script>
  import { DataTable, Figure, Prose } from "carbon-components-svelte";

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

<Prose>
  <p>
    Two of the twelve nodes come close to their limit of 8 GiB each night. The
    other ten stay under 6 GiB.
  </p>
  <Figure
    titleText="Highest memory in 7 days"
    descriptionText="Top 3 of 12 nodes"
  >
    <DataTable size="short" {headers} {rows} />
  </Figure>
  <p>Move the batch jobs to the nodes in Dublin to bring both down.</p>
</Prose>
