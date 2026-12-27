<script>
  import { TreeViewGrid } from "carbon-components-svelte";

  const headers = [
    { key: "text", value: "Name" },
    { key: "status", value: "Status", width: "8rem" },
    {
      key: "cost",
      value: "Cost",
      columnAlign: /** @type {const} */ ("end"),
      width: "8rem",
    },
  ];

  const services = ["payments", "ledger", "search", "identity", "media"];
  const regions = ["us-east", "us-west", "eu-west", "eu-north", "ap-south"];

  // 5 regions with 20 services of 50 instances each: 5,105 rows.
  const nodes = regions.map((region) => ({
    id: region,
    text: region,
    status: "Active",
    cost: "$48,000",
    nodes: Array.from({ length: 20 }, (_, s) => {
      const service = `${services[s % 5]}-${Math.floor(s / 5) + 1}`;
      return {
        id: `${region}/${service}`,
        text: service,
        status: s % 7 === 3 ? "Degraded" : "Active",
        cost: "$2,400",
        nodes: Array.from({ length: 50 }, (_, i) => ({
          id: `${region}/${service}/${i + 1}`,
          text: `${service}-${String(i + 1).padStart(2, "0")}`,
          status: s % 7 === 3 && i % 9 === 0 ? "Stopped" : "Active",
          cost: "$48",
        })),
      };
    }),
  }));
</script>

<TreeViewGrid
  virtualize
  labelText="Cloud resources"
  size="short"
  {headers}
  {nodes}
  expandedIds={nodes.flatMap((region) => [
    region.id,
    ...region.nodes.map((service) => service.id),
  ])}
/>
