<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Id = TreeNode["id"];

  export let nodes: ReadonlyArray<TreeNode> = [
    {
      id: "accounts",
      text: "accounts",
      nodes: [
        { id: "accounts-gateway", text: "gateway.yaml" },
        { id: "accounts-secrets", text: "secrets.yaml" },
      ],
    },
    {
      id: "gateway",
      text: "api-gateway",
      nodes: [
        {
          id: "stage",
          text: "staging",
          nodes: [{ id: "stage-gateway", text: "GATEWAY.yaml" }],
        },
        { id: "gateway-map", text: "map.yaml" },
      ],
    },
    {
      id: "ledger",
      text: "ledger",
      nodes: [{ id: "ledger-gateway", text: "gateway.yaml", disabled: true }],
    },
    { id: "paulo", text: "São Paulo" },
  ];
  export let searchText = "";
  export let expandedIds: ReadonlyArray<Id> = [];
  export let activeId: Id = "";
  export let currentMatchId: Id | null = null;
  export let matchIds: ReadonlyArray<Id> = [];
  export let virtualize: ComponentProps<TreeView>["virtualize"] = undefined;

  export let rootId: Id | null = null;

  let tree: TreeView;
  export const next = () => tree.nextMatch();
  export const previous = () => tree.previousMatch();
</script>

<input aria-label="Search" bind:value={searchText} />
<TreeView
  bind:this={tree}
  labelText="Resources"
  {nodes}
  {searchText}
  {virtualize}
  {rootId}
  bind:expandedIds
  bind:activeId
  bind:currentMatchId
  bind:matchIds
/>
<output data-testid="open">{expandedIds.join(" ")}</output>
<output data-testid="current">{currentMatchId ?? "none"}</output>
<output data-testid="matches">{matchIds.join(" ")}</output>
