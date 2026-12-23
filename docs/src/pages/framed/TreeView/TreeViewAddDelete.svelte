<script>
  import {
    Button,
    ContextMenuDivider,
    ContextMenuOption,
    NotificationQueue,
    Stack,
    Toggle,
    TreeView,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  let treeView;
  let toasts;
  let toastId;
  let offline = false;
  let expandedIds = ["config"];
  let undos = [];
  let undoing = false;
  let nodes = [
    {
      id: "config",
      text: "Configuration",
      nodes: [
        { id: "map", text: "config-map.yaml" },
        { id: "policy", text: "network-policy.yaml" },
        { id: "schedule", text: "settlement-schedule.yaml" },
      ],
    },
    {
      id: "deploy",
      text: "Deployments",
      nodes: [
        { id: "api", text: "api.yaml" },
        { id: "worker", text: "worker.yaml" },
      ],
    },
    { id: "secrets", text: "Secrets", nodes: [] },
  ];

  /** Stands for your request. */
  function save() {
    return new Promise((resolve, reject) => {
      setTimeout(offline ? reject : resolve, 400);
    });
  }

  function validateName(name, { parent, siblings }) {
    if (name.includes("/")) return "A name can't have a slash";
    if (siblings.some((node) => node.text === name)) {
      return `${name} is already in ${parent?.text ?? "Resources"}`;
    }
    return null;
  }

  /** The tree with `change` applied to every list of nodes in it. */
  function mapLists(list, change, parentId = null) {
    return change(list, parentId).map((node) =>
      node.nodes
        ? { ...node, nodes: mapLists(node.nodes, change, node.id) }
        : node,
    );
  }

  function count(node) {
    return (node.nodes ?? []).reduce((sum, item) => sum + 1 + count(item), 0);
  }

  /** Shows this toast in place of the last one. */
  function notify(toast) {
    toasts.remove(toastId);
    toastId = toasts.add(toast);
  }

  /** Waits for the server, then changes the nodes. */
  function apply(detail, { done, failed, change, undo }) {
    detail.waitUntil(
      save().then(
        () => {
          const before = nodes;
          nodes = mapLists(nodes, change);
          if (undoing) return;
          undos = [...undos, () => undo(before)];
          notify({
            kind: "success",
            title: done,
            action: { label: "Undo", onClick: undoLast },
          });
        },
        (error) => {
          notify({
            kind: "error",
            title: failed,
            subtitle: "The server didn't answer.",
          });
          throw error;
        },
      ),
    );
  }

  async function undoLast() {
    const undo = undos.at(-1);
    if (!undo) return;
    undos = undos.slice(0, -1);
    toasts.remove(toastId);
    undoing = true;
    await undo();
    undoing = false;
  }

  /** Puts the nodes back as they were, with the focus on this one. */
  async function restore(before, id) {
    nodes = before;
    await tick();
    treeView.showNode(id, { select: false });
  }

  function rename({ detail }) {
    const { id, text, previousText } = detail;
    apply(detail, {
      done: `${previousText} renamed`,
      failed: `${previousText} wasn't renamed`,
      change: (list) =>
        list.map((node) => (node.id === id ? { ...node, text } : node)),
      undo: (before) => restore(before, id),
    });
  }

  function add({ detail }) {
    const node = { id: crypto.randomUUID(), ...detail.node };
    apply(detail, {
      done: `${node.text} added`,
      failed: `${node.text} wasn't added`,
      change: (list, parentId) =>
        parentId === detail.parentId ? [...list, node] : list,
      undo: () => treeView.deleteNode(node.id),
    });
  }

  function remove({ detail }) {
    const node = treeView.getNode(detail.id);
    const inside = count(node);
    apply(detail, {
      done: inside
        ? `${node.text} and ${inside} inside it deleted`
        : `${node.text} deleted`,
      failed: `${node.text} wasn't deleted`,
      change: (list) => list.filter((item) => item.id !== node.id),
      undo: (before) => restore(before, node.id),
    });
  }

  function handleKeydown(event) {
    if (event.key !== "z" || !(event.metaKey || event.ctrlKey)) return;
    // A field has its own undo.
    if (event.shiftKey || event.target.closest("input, textarea")) return;
    event.preventDefault();
    undoLast();
  }
</script>

<!-- The tree keeps its keys from bubbling to the window. -->
<svelte:window on:keydown|capture={handleKeydown} />

<NotificationQueue bind:this={toasts} />

<Stack gap={6}>
  <Button on:click={() => treeView.addNode(null)}>New resource</Button>
  <Toggle
    labelText="Server"
    labelA="Answers"
    labelB="Refuses changes"
    bind:toggled={offline}
  />
  <div>
    <TreeView
      bind:this={treeView}
      bind:expandedIds
      labelText="Resources"
      {nodes}
      editable
      {validateName}
      newNodeText={(parent) => `New resource in ${parent?.text ?? "Resources"}`}
      on:rename={rename}
      on:add={add}
      on:delete={remove}
    >
      <svelte:fragment slot="menu" let:node>
        <ContextMenuOption
          labelText="New resource"
          on:click={() => treeView.addNode(node.id)}
        />
        <ContextMenuOption
          labelText="Rename"
          shortcut="F2"
          on:click={() => treeView.editNode(node.id)}
        />
        <ContextMenuDivider />
        <ContextMenuOption
          kind="danger"
          labelText="Delete"
          shortcut="Delete"
          on:click={() => treeView.deleteNode(node.id)}
        />
      </svelte:fragment>
    </TreeView>
  </div>
</Stack>
