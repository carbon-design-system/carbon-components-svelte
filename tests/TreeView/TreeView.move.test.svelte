<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import { applyTreeMove } from "carbon-components-svelte/utils/tree-move.js";
  import type { ComponentProps } from "svelte";

  type Id = TreeNode["id"];

  export let nodes: ReadonlyArray<TreeNode> = [
    {
      id: "config",
      text: "Configuration",
      nodes: [
        { id: "map", text: "config-map.yaml" },
        { id: "off", text: "off.yaml", disabled: true },
        { id: "policy", text: "network-policy.yaml" },
      ],
    },
    {
      id: "deploy",
      text: "Deployments",
      nodes: [
        { id: "api", text: "api.yaml" },
        { id: "map-2", text: "config-map.yaml" },
      ],
    },
    { id: "secrets", text: "Secrets", nodes: [] },
    { id: "readme", text: "README" },
  ];
  export let expandedIds: ReadonlyArray<Id> = ["config"];
  export let ordered = false;
  export let virtualize: ComponentProps<TreeView>["virtualize"] = undefined;
  export let canMove: ComponentProps<TreeView>["canMove"] = undefined;
  /** What the server answers. Without it, the handler doesn't wait. */
  export let save: (() => Promise<unknown>) | undefined = undefined;
  export let onEvent: (type: string, detail: object) => void = () => {};

  let tree: TreeView;
  export const moveNode = (id: Id, parentId: Id | null, index?: number) =>
    tree.moveNode(id, parentId, index);
  export const undoMove = () => tree.undoMove();
  export const openMoveDialog = (id: Id) => tree.openMoveDialog(id);
</script>

<TreeView
  bind:this={tree}
  labelText="Resources"
  movable
  {ordered}
  {nodes}
  {virtualize}
  {canMove}
  bind:expandedIds
  on:move={({ detail }) => {
    const { waitUntil, ...move } = detail;
    onEvent("move", move);
    const apply = () => {
      nodes = applyTreeMove(nodes, detail);
    };
    if (save) waitUntil(save().then(apply));
    else apply();
  }}
  on:move:refused={({ detail }) => onEvent("refused", detail)}
/>
