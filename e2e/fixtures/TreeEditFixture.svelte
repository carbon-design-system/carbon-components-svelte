<script lang="ts">
  import { ContextMenuOption, TreeView } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  type Nodes = NonNullable<ComponentProps<TreeView>["nodes"]>;

  const params = new URLSearchParams(location.search);

  let nodes: Nodes = [
    {
      id: "config",
      text: "Configuration",
      nodes: [
        { id: "map", text: "config-map.yaml" },
        { id: "policy", text: "network-policy.yaml" },
        { id: "schedule", text: "settlement-schedule.yaml" },
      ],
    },
    { id: "deploy", text: "Deployments", nodes: [{ id: "api", text: "api" }] },
    { id: "ledger", text: "ledger" },
  ];

  let treeView: TreeView;

  /** @param change Gets every list of nodes with the id of its branch. */
  function mapLists(
    list: Nodes,
    change: (list: Nodes, parentId: unknown) => Nodes,
    parentId: unknown = null,
  ): Nodes {
    return change(list, parentId).map((node) =>
      node.nodes
        ? { ...node, nodes: [...mapLists(node.nodes, change, node.id)] }
        : node,
    );
  }
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; width: 18rem; min-height: 18rem; padding: 1rem"
>
  <TreeView
    bind:this={treeView}
    labelText="Resources"
    {nodes}
    editable
    expandedIds={["config"]}
    size={params.has("compact") ? "compact" : "default"}
    virtualize={params.get("mode") === "virtual" ? true : undefined}
    validateName={(name, { parent, siblings }) =>
      siblings.some((node) => node.text === name)
        ? `${name} is already in ${parent?.text ?? "Resources"}`
        : null}
    on:rename={({ detail }) => {
      nodes = mapLists(nodes, (list) =>
        list.map((node) =>
          node.id === detail.id ? { ...node, text: detail.text } : node,
        ),
      );
    }}
    on:add={({ detail }) => {
      nodes = mapLists(nodes, (list, parentId) =>
        parentId === detail.parentId
          ? [...list, { id: detail.node.text, ...detail.node }]
          : list,
      );
    }}
    on:delete={({ detail }) => {
      nodes = mapLists(nodes, (list) =>
        list.filter((node) => node.id !== detail.id),
      );
    }}
  >
    <svelte:fragment slot="menu" let:node>
      <ContextMenuOption
        labelText="New"
        on:click={() => treeView.addNode(node.id)}
      />
      <ContextMenuOption
        labelText="New at the top level"
        on:click={() => treeView.addNode(null)}
      />
      <ContextMenuOption
        labelText="Rename"
        shortcut="F2"
        on:click={() => treeView.editNode(node.id)}
      />
      <ContextMenuOption
        kind="danger"
        labelText="Delete"
        shortcut="Delete"
        on:click={() => treeView.deleteNode(node.id)}
      />
    </svelte:fragment>
  </TreeView>
</main>
