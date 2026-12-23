<script lang="ts">
  import {
    ContextMenuDivider,
    ContextMenuOption,
    TreeView,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);

  const nodes: NonNullable<ComponentProps<TreeView>["nodes"]> = [
    {
      id: "accounts",
      text: "accounts",
      nodes: [
        { id: "config", text: "config-map.yaml", badge: "2h" },
        { id: "schedule", text: "settlement-schedule.yaml", badge: "3 days" },
        { id: "secrets", text: "secrets.yaml", badge: 4 },
        { id: "docs", text: "Runbook", href: "#runbook" },
      ],
    },
    { id: "ledger", text: "ledger" },
    { id: "legacy", text: "legacy", disabled: true },
  ];

  let treeView: TreeView;
  let last = "";
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; width: 18rem; padding: 1rem"
>
  <TreeView
    bind:this={treeView}
    labelText="Resources"
    {nodes}
    editable
    activeId="config"
    expandedIds={["accounts"]}
    levelsBelow={params.has("levels") ? "md" : undefined}
    size={params.has("compact") ? "compact" : "default"}
    virtualize={params.get("mode") === "virtual" ? true : undefined}
    on:rename={({ detail }) => (last = `rename ${detail.id} ${detail.text}`)}
  >
    <svelte:fragment slot="menu" let:node>
      <ContextMenuOption
        labelText="Rename"
        shortcut="F2"
        on:click={() => treeView.editNode(node.id)}
      />
      <ContextMenuOption
        labelText="Move to"
        on:click={() => (last = `move ${node.id}`)}
      />
      <ContextMenuDivider />
      <ContextMenuOption
        kind="danger"
        labelText="Delete"
        shortcut="Delete"
        disabled={node.id === "secrets"}
        on:click={() => (last = `delete ${node.id}`)}
      />
    </svelte:fragment>
  </TreeView>
  <p data-testid="last">{last}</p>
</main>
