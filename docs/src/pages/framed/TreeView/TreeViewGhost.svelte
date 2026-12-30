<script>
  import { TreeView } from "carbon-components-svelte";

  const nodes = [
    { id: "accounts", text: "Accounts" },
    {
      id: "payments",
      text: "Payments",
      nodes: [
        { id: "payments/api", text: "API" },
        { id: "payments/worker", text: "Worker" },
      ],
    },
    { id: "ledger", text: "Ledger" },
  ];
</script>

<TreeView
  variant="ghost"
  labelText="Services"
  {nodes}
  activeId="payments/api"
  selectedIds={["payments/api"]}
  expandedIds={["payments"]}
/>
