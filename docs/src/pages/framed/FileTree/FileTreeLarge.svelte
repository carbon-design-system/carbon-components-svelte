<script>
  import { FileTree } from "carbon-components-svelte";

  const services = ["access-log", "fees", "ledger", "payments", "sanctions"];
  const parts = ["api", "reader", "store", "writer"];

  const expandedIds = ["services"];
  const paths = services.flatMap((service) => {
    expandedIds.push(`services/${service}`);
    return parts.flatMap((part) => {
      const folder = `services/${service}/${part}`;
      expandedIds.push(folder);
      return Array.from(
        { length: 100 },
        (_, i) => `${folder}/batch_${String(i + 1).padStart(3, "0")}.go`,
      );
    });
  });
</script>

<FileTree
  labelText="Files"
  {paths}
  {expandedIds}
  changes={{
    "services/access-log/api/batch_004.go": "modified",
    "services/access-log/api/batch_009.go": "added",
  }}
  virtualize
  stickyParents
/>
