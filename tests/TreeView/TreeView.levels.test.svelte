<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView<TreeNode<string>>>;

  export let loadChildren: Props["loadChildren"] = undefined;
  export let searchText = "";
  export let rootId: Props["rootId"] = null;

  let treeView: TreeView<TreeNode<string>>;
  export const addNode = () => treeView.addNode(null);
</script>

<TreeView
  bind:this={treeView}
  labelText="Resources"
  levelsBelow="md"
  pageSize={2}
  nodes={[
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
  ]}
  {loadChildren}
  {searchText}
  bind:rootId
/>
<output data-testid="root">{rootId ?? "none"}</output>
