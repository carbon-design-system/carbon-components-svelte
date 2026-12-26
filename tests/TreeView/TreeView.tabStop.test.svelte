<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<TreeView>;

  export let activeId: Props["activeId"] = undefined;
  export let selectedIds: Props["selectedIds"] = [];
  export let expandedIds: Props["expandedIds"] = [];
  export let checkedIds: Props["checkedIds"] = [];
  export let selectionMode: Props["selectionMode"] = "highlight";
  export let virtualize: Props["virtualize"] = undefined;

  const nodes = [
    { id: "sender", text: "Sender" },
    {
      id: "marks",
      text: "Handling marks",
      nodes: [{ id: "fragile", text: "Fragile" }],
    },
    { id: "line", text: "Line", disabled: true },
    { id: "consignee", text: "Consignee" },
    { id: "footer", text: "Footer" },
  ];
</script>

<button type="button">Before</button>
<TreeView
  labelText="On the label"
  {nodes}
  {activeId}
  {selectionMode}
  {virtualize}
  bind:selectedIds
  bind:expandedIds
  bind:checkedIds
/>
<button type="button">After</button>
