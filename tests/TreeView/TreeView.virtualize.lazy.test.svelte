<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type LazyNode = TreeNode & { hasChildren?: boolean };

  export let nodes: NonNullable<ComponentProps<TreeView>["nodes"]> = [
    { id: "root-a", text: "Folder A", hasChildren: true },
    ...Array.from({ length: 80 }, (_, i) => ({
      id: `pad-${i}`,
      text: `Padding ${i}`,
      hasChildren: true,
    })),
  ];

  let resolveFetch: (() => void) | undefined;

  export function resolveLoad() {
    resolveFetch?.();
  }

  function setChildren(id: LazyNode["id"], children: TreeNode[]) {
    nodes = nodes.map((n) => (n.id === id ? { ...n, nodes: children } : n));
  }

  function handleToggle(event: CustomEvent<LazyNode>) {
    const node = event.detail;
    if (!node.hasChildren || node.nodes) return;

    setChildren(node.id, [
      { id: `${node.id}__loading`, text: "Loading…", disabled: true },
    ]);

    new Promise<void>((resolve) => {
      resolveFetch = resolve;
    }).then(() => {
      setChildren(node.id, [
        { id: `${node.id}-child-1`, text: `${node.text} child 1` },
        { id: `${node.id}-child-2`, text: `${node.text} child 2` },
      ]);
    });
  }
</script>

<TreeView
  {nodes}
  labelText="Lazy virtual tree"
  virtualize={{ maxVisibleRows: 10 }}
  on:toggle={handleToggle}
/>
