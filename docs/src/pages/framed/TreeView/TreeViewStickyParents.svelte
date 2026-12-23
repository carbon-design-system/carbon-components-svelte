<script>
  import { TreeView } from "carbon-components-svelte";

  const regions = ["Dallas", "Frankfurt", "Tokyo"];
  const services = ["accounts", "billing", "ledger", "payments"];
  const parts = ["api", "scheduler", "worker"];
  const files = ["config.yaml", "deployment.yaml", "secrets.yaml"];

  const expandedIds = [];

  function branch(id, text, nodes) {
    expandedIds.push(id);
    return { id, text, nodes };
  }

  const nodes = regions.map((region) =>
    branch(
      region,
      region,
      services.map((service) =>
        branch(
          `${region}/${service}`,
          service,
          parts.map((part) =>
            branch(
              `${region}/${service}/${part}`,
              `${service}-${part}`,
              files.map((file) => ({
                id: `${region}/${service}/${part}/${file}`,
                text: file,
              })),
            ),
          ),
        ),
      ),
    ),
  );
</script>

<TreeView
  labelText="Cluster files"
  {nodes}
  {expandedIds}
  virtualize
  stickyParents
/>
