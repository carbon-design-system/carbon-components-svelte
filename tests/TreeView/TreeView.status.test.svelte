<script lang="ts">
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView>;

  export let rootId: Props["rootId"] = null;
  export let virtualize: Props["virtualize"] = undefined;

  const nodes: Props["nodes"] = [
    {
      id: "frankfurt",
      text: "Frankfurt",
      nodes: [
        { id: "api", text: "api", status: "failed" },
        { id: "worker", text: "worker", status: "caution-minor", badge: "2h" },
      ],
    },
    { id: "tokyo", text: "Tokyo", status: "failed" },
  ];
</script>

<TreeView
  labelText="Resources"
  {nodes}
  {virtualize}
  bind:rootId
  expandedIds={["frankfurt"]}
>
  <svelte:fragment slot="menu">
    <ContextMenuOption labelText="Restart" />
  </svelte:fragment>
</TreeView>
