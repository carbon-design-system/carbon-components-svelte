<script lang="ts">
  import { LayoutDirection, TreeView } from "carbon-components-svelte";

  type Page = { offset: number; limit: number; signal: AbortSignal };

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);
  const size = has("compact") ? "compact" : "default";

  const nodes = [
    {
      id: "payments",
      text: "payments-core",
      nodes: [
        { id: "services", text: "Services", hasChildren: true },
        { id: "logs", text: "Logs", hasChildren: true, count: 230 },
        { id: "secrets", text: "Secrets", hasChildren: true },
        {
          id: "backups",
          text: "Backups",
          hasChildren: true,
          emptyText: "No backups yet",
        },
        { id: "jobs", text: "Jobs", hasChildren: true, count: 3 },
      ],
    },
    { id: "accounts", text: "accounts" },
  ];

  const file = (index: number) => ({
    id: `log-${index}`,
    text: `node-${String(index).padStart(3, "0")}.log`,
  });
  const failed = new Set<string>();

  async function loadChildren(node: { id: string }, page: Page) {
    if (node.id === "jobs") return new Promise<never>(() => {});
    await new Promise((resolve) => setTimeout(resolve, 20));
    if (node.id === "secrets" && !failed.has("secrets")) {
      failed.add("secrets");
      throw new Error("403");
    }
    if (node.id === "logs") {
      const from = page.offset + 1;
      const to = Math.min(page.offset + page.limit, 230);
      return {
        nodes: Array.from({ length: to - from + 1 }, (_, i) => file(from + i)),
        total: 230,
      };
    }
    if (node.id === "backups") return { nodes: [] };
    return { nodes: [{ id: `${node.id}-1`, text: `${node.id}-1` }] };
  }

  let expandedIds = has("closed")
    ? ["payments"]
    : ["payments", "logs", "secrets", "backups", "jobs"];
</script>

<main
  style="inline-size: {params.get('width') ??
    256}px; background: var(--cds-layer)"
>
  <LayoutDirection dir={has("rtl") ? "rtl" : "ltr"}>
    <TreeView
      labelText="Resources"
      {size}
      {nodes}
      {loadChildren}
      pageSize={Number(params.get("page") ?? 4)}
      selectionMode={has("checkbox") ? "checkbox" : "highlight"}
      virtualize={has("virtual") ? { containerHeight: 480 } : undefined}
      bind:expandedIds
    />
  </LayoutDirection>
</main>
