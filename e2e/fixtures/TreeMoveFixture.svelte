<script lang="ts">
  import {
    applyTreeMove,
    ContextMenuOption,
    NotificationQueue,
    TreeView,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  type Nodes = NonNullable<ComponentProps<TreeView>["nodes"]>;

  const params = new URLSearchParams(location.search);
  const isVirtual = params.get("mode") === "virtual";
  const long = Number(params.get("long") ?? 0);

  let nodes: Nodes = [
    {
      id: "payments",
      text: "payments-core",
      nodes: [
        {
          id: "config",
          text: "Configuration",
          nodes: [
            { id: "map", text: "config-map.yaml" },
            { id: "policy", text: "network-policy.yaml" },
            { id: "schedule", text: "settlement-schedule.yaml" },
          ],
        },
        { id: "secrets", text: "Secrets", nodes: [] },
        {
          id: "deploy",
          text: "Deployments",
          nodes: [
            { id: "api", text: "api.yaml" },
            { id: "map-2", text: "config-map.yaml" },
          ],
        },
      ],
    },
    {
      id: "production",
      text: "production",
      nodes: [{ id: "ledger", text: "ledger.yaml" }],
    },
    ...Array.from({ length: long }, (_, i) => ({
      id: `file-${i}`,
      text: `report-${i + 1}.yaml`,
    })),
  ];
  let treeView: TreeView;
  let queue: NotificationQueue;

  const height = params.get("height");
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; width: 20rem; min-height: 26rem; padding: 1rem"
>
  <div style:height style:overflow-y={height ? "auto" : undefined}>
    <TreeView
      bind:this={treeView}
      labelText="Resources"
      {nodes}
      movable
      ordered={params.has("ordered")}
      expandedIds={["payments", "config"]}
      size={params.has("compact") ? "compact" : "default"}
      virtualize={isVirtual ? { containerHeight: 256 } : undefined}
      canMove={(_, parent) =>
        parent?.id === "production" ? "production is locked" : true}
      on:move={({ detail }) => {
        nodes = applyTreeMove(nodes, detail);
        if (detail.undo) return;
        queue.add({
          kind: "success",
          title: `${treeView.getNode(detail.id)?.text} moved`,
          action: { label: "Undo", onClick: () => treeView.undoMove() },
        });
      }}
      on:move:refused={({ detail }) => {
        queue.add({
          kind: "error",
          title: "Can't move it there",
          subtitle: detail.reason,
        });
      }}
    >
      <svelte:fragment slot="menu" let:node>
        <ContextMenuOption
          labelText="Move to"
          on:click={() => treeView.openMoveDialog(node.id)}
        />
      </svelte:fragment>
    </TreeView>
  </div>
</main>
<NotificationQueue bind:this={queue} />
