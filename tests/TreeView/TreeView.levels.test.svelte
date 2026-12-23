<script lang="ts">
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView<TreeNode<string>>>;

  export let loadChildren: Props["loadChildren"] = undefined;
  export let searchText = "";
  export let rootId: Props["rootId"] = null;

  let treeView: TreeView<TreeNode<string>>;
  export const addNode = () => treeView.addNode(null);

  let nodes: TreeNode<string>[] = [
    { id: "logs", text: "Logs", hasChildren: true },
    {
      id: "frankfurt",
      text: "Frankfurt",
      nodes: [
        {
          id: "accounts",
          text: "accounts",
          nodes: [{ id: "api", text: "api.yaml", status: "failed" }],
        },
      ],
    },
  ];
</script>

<TreeView
  bind:this={treeView}
  labelText="Resources"
  levelsBelow="md"
  pageSize={2}
  {nodes}
  {loadChildren}
  {searchText}
  bind:rootId
  on:delete={() => (nodes = nodes.slice(0, 1))}
>
  <svelte:fragment slot="menu" let:node>
    <ContextMenuOption
      labelText="Delete"
      on:click={() => treeView.deleteNode(node.id)}
    />
  </svelte:fragment>
</TreeView>
<output data-testid="root">{rootId ?? "none"}</output>
