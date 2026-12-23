<script>
  import {
    ContextMenuDivider,
    ContextMenuOption,
    TreeView,
  } from "carbon-components-svelte";

  let treeView;
  let nodes = [
    {
      id: "accounts",
      text: "accounts",
      nodes: [
        { id: "config", text: "config-map.yaml" },
        { id: "schedule", text: "settlement-schedule.yaml" },
        { id: "secrets", text: "secrets.yaml", locked: true },
      ],
    },
    {
      id: "ledger",
      text: "ledger",
      nodes: [{ id: "ledger-config", text: "config-map.yaml" }],
    },
  ];

  /** The nodes without `id`, with `change` applied to the others. */
  function update(list, change) {
    return list.map(change).flatMap((node) => {
      if (!node) return [];
      if (!node.nodes) return [node];
      return [{ ...node, nodes: update(node.nodes, change) }];
    });
  }
</script>

<TreeView
  bind:this={treeView}
  labelText="Resources"
  {nodes}
  editable
  expandedIds={["accounts"]}
  on:rename={({ detail }) => {
    nodes = update(nodes, (node) =>
      node.id === detail.id ? { ...node, text: detail.text } : node,
    );
  }}
>
  <svelte:fragment slot="menu" let:node>
    <ContextMenuOption
      labelText="Rename"
      shortcut="F2"
      on:click={() => treeView.editNode(node.id)}
    />
    <ContextMenuDivider />
    <ContextMenuOption
      kind="danger"
      labelText="Delete"
      shortcut="Delete"
      disabled={node.locked}
      on:click={() => {
        nodes = update(nodes, (item) => (item.id === node.id ? null : item));
      }}
    />
  </svelte:fragment>
</TreeView>
