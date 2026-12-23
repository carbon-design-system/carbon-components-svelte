<script>
  import { TreeView } from "carbon-components-svelte";

  const nodes = [
    { id: "services", text: "Services", hasChildren: true, count: 3 },
    { id: "logs", text: "Logs", hasChildren: true, count: 230 },
    { id: "secrets", text: "Secrets", hasChildren: true },
    {
      id: "backups",
      text: "Backups",
      hasChildren: true,
      emptyText: "No backups yet",
    },
  ];

  const services = ["billing", "ledger", "payouts"];
  let secretsRequests = 0;

  // Stands in for a server.
  async function loadChildren(node, { offset, limit }) {
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (node.id === "services") {
      return { nodes: services.map((name) => ({ id: name, text: name })) };
    }

    if (node.id === "logs") {
      const total = 230;
      const length = Math.min(limit, total - offset);
      const logs = Array.from({ length }, (_, i) => {
        const number = String(offset + i + 1).padStart(3, "0");
        return { id: `node-${number}`, text: `node-${number}.log` };
      });
      return { nodes: logs, total };
    }

    if (node.id === "secrets") {
      secretsRequests += 1;
      if (secretsRequests === 1) throw new Error("503 Service Unavailable");
      return { nodes: [{ id: "db-password", text: "db-password" }] };
    }

    return { nodes: [] };
  }
</script>

<TreeView
  labelText="payments-core"
  {nodes}
  {loadChildren}
  pageSize={10}
  virtualize={{ containerHeight: 400 }}
/>
