---
components: ["FileTree"]
description: A file tree shows the files of a project from a list of paths, with what changed and the problems in each file.
keywords: ["explorer", "folders", "directory"]
---

<script>
  import { FileTree } from "carbon-components-svelte";
</script>

## Basic

Set `paths` to the files, in any order. The folders come from the paths, before the files, and both are sorted by name. The id of a row is its path, so `activeId`, `selectedIds` and `expandedIds` hold paths.

<FileSource src="/framed/FileTree/FileTree" />

`FileTree` is a [TreeView](/components/TreeView) for files. It has the same keys, and takes the same props, such as [`variant`](/components/TreeView#ghost), `multiselect`, `selectionMode` and [`virtualize`](/components/TreeView#virtualization) for a project with thousands of files. For other things than files, use `TreeView`.

### Changes and problems

`changes` puts a letter at the end of a row, by path. `problems` puts a red count before the letter. A closed folder shows the sum of the problems in it, and how many files in it changed.

| Change | Letter |
| --- | --- |
| `"added"` | A |
| `"modified"` | M |
| `"deleted"` | D |
| `"conflict"` | U |

A file that git doesn't track yet is `"added"`. Some editors use U for it.

Screen readers hear a word in place of the letter. Translate the words with `changeText`, `changesInsideText`, `problemsText` and `problemsInsideText`.

A deleted file is only in the tree while `paths` has it.

## Folders with one child

A folder that only holds another folder shares a row with it, as in "internal / writer". The id of the row is the path of the last folder. Set `joinFolders` to `false` to give each folder a row.

<FileTree
  labelText="Files"
  joinFolders={false}
  paths={["services/ledger/internal/writer/main.go", "services/ledger/README.md"]}
  expandedIds={["services", "services/ledger", "services/ledger/internal"]}
/>

## Filter

Filter `paths` to show only some files, and set `searchText` to mark the part of the name that was found. With `searchText`, the number on a closed folder is its matches, and the changes and problems in it are not shown.

<FileSource src="/framed/FileTree/FileTreeFilter" />

## Rename, add, move and delete

With `editable` and `movable`, the tree reports what the user did, and your handler changes `paths`. The tree follows the new paths: a folder that was open stays open, and the file keeps the focus and the selection.

To rename a row with several folders, the user edits the name of the last one. End a path with a slash to keep a folder with nothing in it.

<FileSource src="/framed/FileTree/FileTreeEdit" />

## Load folders when they open

Set `loadChildren` and end the path of a folder with a slash to load its files when it opens. It works as [in `TreeView`](/components/TreeView#lazy-loading): the nodes have an `id`, which is their path, and a `text`.

## Large folder

Set `virtualize` for a project with thousands of files: only the rows in view are in the page. With `stickyParents`, the folders of the first row stay at the top while the tree scrolls. Click one to go to it.

<FileSource src="/framed/FileTree/FileTreeLarge" />

## Icons

Set `getIcon` to choose an icon by path. Without one, a file has the document icon and a folder the folder icon.
