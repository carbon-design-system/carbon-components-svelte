<script>
  import {
    ContextMenuDivider,
    ContextMenuOption,
    FileTree,
  } from "carbon-components-svelte";

  let tree;
  let paths = [
    "README.md",
    "go.mod",
    "platform/certs/ca.pem",
    "platform/pgpool/dial_linux.go",
    "platform/pgpool/pgpool.go",
    "services/ledger/internal/writer/main.go",
    "services/ledger/internal/writer/store.go",
  ];

  const isIn = (path, folder) => path.startsWith(`${folder}/`);
  const join = (folder, name) => (folder === null ? name : `${folder}/${name}`);
  const folderOf = (path) =>
    path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : null;

  /** Changes the path of a file, or of all files in a folder. */
  function rename(from, to) {
    paths = paths.map((path) =>
      path === from || isIn(path, from) ? to + path.slice(from.length) : path,
    );
  }

  function validateName(name, { siblings }) {
    if (name.includes("/")) return "A name can't have a slash";
    if (siblings.some((node) => node.text === name)) return `${name} is taken`;
    return null;
  }
</script>

<FileTree
  bind:this={tree}
  labelText="Files"
  {paths}
  editable
  movable
  {validateName}
  newNodeText={(folder) => `New file in ${folder?.text ?? "the project"}`}
  expandedIds={["platform", "platform/pgpool"]}
  on:rename={({ detail: { id, text } }) => rename(id, join(folderOf(id), text))}
  on:move={({ detail: { id, parentId } }) =>
    rename(id, join(parentId, id.slice(id.lastIndexOf("/") + 1)))}
  on:add={({ detail: { parentId, node } }) => {
    // A slash at the end keeps a folder with nothing in it.
    paths = [...paths, join(parentId, node.text) + (node.nodes ? "/" : "")];
  }}
  on:delete={({ detail: { id } }) => {
    paths = paths.filter((path) => path !== id && !isIn(path, id));
  }}
>
  <svelte:fragment slot="menu" let:node>
    <ContextMenuOption
      labelText="New file"
      on:click={() => tree.addNode(node.id)}
    />
    <ContextMenuOption
      labelText="New folder"
      on:click={() => tree.addNode(node.id, { nodes: [] })}
    />
    <ContextMenuDivider />
    <ContextMenuOption
      labelText="Rename"
      shortcut="F2"
      on:click={() => tree.editNode(node.id)}
    />
    <ContextMenuOption
      labelText="Move to…"
      on:click={() => tree.openMoveDialog(node.id)}
    />
    <ContextMenuDivider />
    <ContextMenuOption
      kind="danger"
      labelText="Delete"
      shortcut="Delete"
      on:click={() => tree.deleteNode(node.id)}
    />
  </svelte:fragment>
</FileTree>
