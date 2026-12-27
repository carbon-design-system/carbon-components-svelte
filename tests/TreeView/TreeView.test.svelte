<script lang="ts">
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import Analytics from "carbon-icons-svelte/lib/Analytics.svelte";
  import type { ComponentProps } from "svelte";
  import { cloudProducts } from "./fixtures";

  /** Spies for the per-node `select`, `toggle` and `focus` events. */
  export let onSelect: (detail: unknown) => void = () => {};
  export let onToggle: (detail: unknown) => void = () => {};
  export let onFocus: (detail: unknown) => void = () => {};
  /** Spy for every `selectedIds` value, including the initial one. */
  export let onSelectedIds: (
    ids: ReadonlyArray<string | number>,
  ) => void = () => {};

  let treeview: TreeView;
  let selectedIds: (string | number)[] = [];
  const [first, ...rest] = cloudProducts();
  const nodes: ComponentProps<TreeView>["nodes"] = [
    { ...first, icon: Analytics },
    ...rest,
  ];

  $: onSelectedIds(selectedIds);

  export const expandAll = () => treeview.expandAll();
  export const collapseAll = () => treeview.collapseAll();
  export const expandNodes: TreeView["expandNodes"] = (filter) =>
    treeview.expandNodes(filter);
  export const collapseNodes: TreeView["collapseNodes"] = (filter) =>
    treeview.collapseNodes(filter);
</script>

<TreeView
  bind:this={treeview}
  size="compact"
  labelText="Cloud Products"
  {nodes}
  bind:selectedIds
  on:select={({ detail }) => onSelect(detail)}
  on:toggle={({ detail }) => onToggle(detail)}
  on:focus={({ detail }) => onFocus(detail)}
  let:node
>
  {node.text}
</TreeView>
