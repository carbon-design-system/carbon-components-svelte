<script>
  import {
    applyTreeMove,
    ContextMenuOption,
    NotificationQueue,
    TreeView,
  } from "carbon-components-svelte";

  let treeView;
  let toasts;
  let toastId;
  let nodes = [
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
        {
          id: "deploy",
          text: "Deployments",
          nodes: [
            { id: "api", text: "api.yaml" },
            { id: "worker", text: "worker.yaml" },
          ],
        },
        { id: "secrets", text: "Secrets", nodes: [] },
      ],
    },
    {
      id: "production",
      text: "production",
      locked: true,
      nodes: [{ id: "ledger", text: "ledger.yaml" }],
    },
  ];

  /** Shows this toast in place of the last one. */
  function notify(toast) {
    toasts.remove(toastId);
    toastId = toasts.add(toast);
  }

  function move({ detail }) {
    nodes = applyTreeMove(nodes, detail);
    if (detail.undo) {
      toasts.remove(toastId);
      return;
    }
    const { text } = treeView.getNode(detail.id);
    const parent = treeView.getNode(detail.parentId);
    notify({
      kind: "success",
      title: `${text} moved to ${parent?.text ?? "Resources"}`,
      action: { label: "Undo", onClick: () => treeView.undoMove() },
    });
  }
</script>

<NotificationQueue bind:this={toasts} />

<TreeView
  bind:this={treeView}
  labelText="Resources"
  {nodes}
  expandedIds={["payments", "config"]}
  movable
  canMove={(_, parent) => (parent?.locked ? `${parent.text} is locked` : true)}
  on:move={move}
  on:move:refused={({ detail }) => {
    notify({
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
    <ContextMenuOption
      labelText="Cut"
      on:click={() => treeView.cutNode(node.id)}
    />
    <ContextMenuOption
      labelText="Paste"
      on:click={() => treeView.pasteNode(node.id)}
    />
  </svelte:fragment>
</TreeView>
