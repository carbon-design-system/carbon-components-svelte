<script lang="ts">
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  type Id = TreeNode["id"];

  export let nodes: ReadonlyArray<TreeNode> = [
    {
      id: "config",
      text: "Configuration",
      nodes: [
        { id: "map", text: "config-map.yaml" },
        { id: "off", text: "Off", disabled: true },
        { id: "secrets", text: "secrets.yaml" },
      ],
    },
    {
      id: "deploy",
      text: "Deployments",
      nodes: [{ id: "api", text: "api.yaml" }],
    },
    { id: "readme", text: "README" },
  ];
  export let expandedIds: ReadonlyArray<Id> = ["config", "deploy"];
  export let virtualize: ComponentProps<TreeView>["virtualize"] = undefined;
  /** What the server answers. Without it, the handlers don't wait. */
  export let save: (() => Promise<unknown>) | undefined = undefined;
  export let onEvent: (type: string, detail: object) => void = () => {};

  let tree: TreeView;
  export const editNode = (id: Id) => tree.editNode(id);
  export const addNode = (id: Id | null, fields?: Partial<TreeNode>) =>
    tree.addNode(id, fields);
  export const deleteNode = (id: Id) => tree.deleteNode(id);

  function update(
    list: ReadonlyArray<TreeNode>,
    id: Id,
    change: (node: TreeNode) => TreeNode | null,
  ): TreeNode[] {
    return list.flatMap((node) => {
      const next = node.id === id ? change(node) : node;
      if (!next) return [];
      return next.nodes
        ? { ...next, nodes: update(next.nodes, id, change) }
        : next;
    });
  }
  const sorted = (list: ReadonlyArray<TreeNode>) =>
    [...list].sort((a, b) => a.text.localeCompare(b.text));

  function handle(
    type: string,
    { waitUntil, ...detail }: { waitUntil: (work: Promise<unknown>) => void },
    apply: () => void,
  ) {
    onEvent(type, detail);
    if (save) waitUntil(save().then(apply));
    else apply();
  }
</script>

<button type="button" on:click={() => tree.addNode(null)}>New</button>
<TreeView
  bind:this={tree}
  labelText="Resources"
  editable
  {nodes}
  {virtualize}
  bind:expandedIds
  validateName={(name, { parent, siblings }) =>
    siblings.some((node) => node.text === name)
      ? `${name} is already in ${parent?.text ?? "Resources"}`
      : null}
  on:rename={({ detail }) =>
    handle("rename", detail, () => {
      nodes = sorted(
        update(nodes, detail.id, (node) => ({ ...node, text: detail.text })),
      );
    })}
  on:add={({ detail }) =>
    handle("add", detail, () => {
      const node = { id: `new-${detail.node.text}`, ...detail.node };
      nodes =
        detail.parentId === null
          ? [...nodes, node]
          : update(nodes, detail.parentId, (parent) => ({
              ...parent,
              nodes: [...(parent.nodes ?? []), node],
            }));
    })}
  on:delete={({ detail }) =>
    handle("delete", detail, () => {
      nodes = update(nodes, detail.id, () => null);
    })}
/>
<button type="button">After</button>
