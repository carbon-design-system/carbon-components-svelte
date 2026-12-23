<script lang="ts">
  import { LayoutDirection, TreeView } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);

  const files = [
    "deployment.yaml",
    "service.yaml",
    "config-map.yaml",
    "secrets.yaml",
    "autoscaler.yaml",
    "network-policy.yaml",
  ];
  const service = (region: string, name: string) => ({
    id: `${region}/${name}`,
    text: name,
    badge: has("badge") ? files.length : undefined,
    nodes: files.map((file) => ({
      id: `${region}/${name}/${file}`,
      text: file,
    })),
  });
  const nodes = [
    {
      id: "frankfurt",
      text: "Frankfurt",
      nodes: [
        service("frankfurt", "accounts"),
        service("frankfurt", "payments-reconciliation"),
        {
          id: "frankfurt/ledger",
          text: "ledger",
          hasChildren: true,
          count: 180,
        },
      ],
    },
    {
      id: "dallas",
      text: "Dallas",
      nodes: [
        service("dallas", "statements"),
        { ...service("dallas", "fraud-check"), disabled: true },
      ],
    },
    { id: "readme", text: "readme.md" },
  ];

  let checkedIds = [
    ...files.slice(0, 5).map((file) => `frankfurt/accounts/${file}`),
    ...files
      .slice(2)
      .map((file) => `frankfurt/payments-reconciliation/${file}`),
    "frankfurt/ledger",
  ];
  let expandedIds = ["frankfurt", "frankfurt/accounts", "dallas"];
</script>

<main
  style="inline-size: {params.get('width') ??
    304}px; background: var(--cds-layer)"
>
  <LayoutDirection dir={has("rtl") ? "rtl" : "ltr"}>
    <TreeView
      labelText="Resources"
      selectionMode="checkbox"
      showCheckedCount
      size={has("compact") ? "compact" : "default"}
      virtualize={has("virtual") ? { containerHeight: 480 } : undefined}
      {nodes}
      bind:checkedIds
      bind:expandedIds
    />
  </LayoutDirection>
</main>
