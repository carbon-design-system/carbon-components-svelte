<script lang="ts">
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import FileTree from "carbon-components-svelte/FileTree/FileTree.svelte";
  import type { ComponentProps } from "svelte";

  export let paths: string[] = [
    "go.mod",
    "Makefile",
    "platform/pgpool/pgpool.go",
    "platform/pgpool/dial.go",
    "platform/certs/ca.pem",
    "services/ledger/internal/writer/main.go",
  ];
  export let changes: ComponentProps<FileTree>["changes"] = {};
  export let problems: ComponentProps<FileTree>["problems"] = {};
  export let joinFolders: ComponentProps<FileTree>["joinFolders"] = true;
  export let loadChildren: ComponentProps<FileTree>["loadChildren"] = undefined;
  export let virtualize: ComponentProps<FileTree>["virtualize"] = undefined;
  export let stickyParents: ComponentProps<FileTree>["stickyParents"] = false;
  export let searchText = "";
  export let expandedIds: ReadonlyArray<string> = [];
  export let selectedIds: ReadonlyArray<string> = [];
  export let hasMenu = false;

  let tree: FileTree;

  export function getTree() {
    return tree;
  }

  function rename(from: string, to: string) {
    paths = paths.map((path) =>
      path === from || path.startsWith(`${from}/`)
        ? to + path.slice(from.length)
        : path,
    );
  }

  const folderOf = (path: string) => path.slice(0, path.lastIndexOf("/") + 1);
</script>

{#if hasMenu}
  <FileTree labelText="Files" {paths}>
    <svelte:fragment slot="menu" let:node>
      <ContextMenuOption labelText="Copy {node.id}" />
    </svelte:fragment>
  </FileTree>
{:else}
  <FileTree
    bind:this={tree}
    labelText="Files"
    editable
    movable
    {paths}
    {changes}
    {problems}
    {joinFolders}
    {loadChildren}
    {virtualize}
    {stickyParents}
    {searchText}
    bind:expandedIds
    bind:selectedIds
    on:rename={({ detail }) =>
      rename(detail.id, folderOf(detail.id) + detail.text)}
    on:add={({ detail }) => {
      const { parentId, node } = detail;
      paths = [
        ...paths,
        `${parentId === null ? "" : `${parentId}/`}${node.text}${node.nodes ? "/" : ""}`,
      ];
    }}
    on:move={({ detail }) =>
      rename(
        detail.id,
        `${detail.parentId === null ? "" : `${detail.parentId}/`}${detail.id.slice(folderOf(detail.id).length)}`,
      )}
  />
{/if}
