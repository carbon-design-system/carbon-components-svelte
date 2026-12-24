---
title: Resource explorer
layout: guide
description: "A recipe for a tree next to a table and the details of one resource: what is selected, where the focus goes, what each width shows, and one Undo for every change."
---

## Try it

Pick a resource in the tree, the table, or the path above it, and the other panes follow. Press <DocKbd label="F8" /> in the tree to go to the next problem, check a few files to move them together, or open "Tokyo", which loads from a server and fails the first time.

<FileSource src="/framed/ResourceExplorer/ResourceExplorer" />

The page is a [TreeView](/components/TreeView), a [DataTable](/components/DataTable), a [DescriptionList](/components/DescriptionList), and a [NotificationQueue](/components/NotificationQueue). Open the isolated preview for all three panes. The data at the top of the example, and `fetchChildren`, stand in for your server.

## A recipe, not a component

Each part works alone. On one page, they compete for the same keys and the same idea of what is selected. The example has a rule for each conflict, and the rules hold for other parts too, such as a list in place of the table.

| Conflict | Rule |
| --- | --- |
| The tree and the table each have a selection | One resource is picked, in `activeId`, and every pane shows it. The table shows the branch, or the branch around a file. |
| Picking and checking | A click picks one. Checkboxes are only in the table, for a few at once, and are cleared when something else is picked. |
| The end of the line above the tree | Matches while the reader searches, else the number of problems. Its height never changes. |
| Search and the open branches | A match opens the branches above it. They close again when the search is cleared, except the ones above the picked resource. |
| Sorting | Only the table sorts. The tree keeps its order. |
| A branch that isn't loaded | One request, from `loadChildren`. The tree shows a loading row, and the table a skeleton. |
| Status | A closed branch counts the problems inside. The table shows an icon and a word, and the details say why. |

## Focus and keys

The focus stays in the pane where the reader clicked. When what they clicked is gone, such as a row of a table that now shows another branch, the pane takes the focus. Give it `tabindex="-1"` and a name, so that a screen reader says "Resources in accounts".

| Key | What it does |
| --- | --- |
| <DocKbd label="Escape" /> | Closes the menu, dialog, or name field first. In the tree it then goes to the search field, and there it clears the search. |
| <DocKbd label="F8" /> | Goes to the next problem in the tree, and picks it. <DocKbd label="Shift" /> + <DocKbd label="F8" /> goes back. |
| <DocKbd label="Enter" /> | In the search field, goes to the next match. |
| <DocKbd label="Down" /> | In the search field, goes to the match in the tree. |

## Changes

Rename, move, and delete are in the menu of a tree row, the menu of a table row, and the details. Each ends in the same function, `apply`, which changes `nodes` and shows one toast with "Undo". Undo also picks the resource that was picked before.

The dialog for "Move to" takes one resource or several, and says which branches can't take them. If you move one at a time, use [`openMoveDialog`](/components/TreeView#moving-nodes) of the tree.

## Widths

| Window | What it shows |
| --- | --- |
| 1312px and wider | The tree, the table, and the details |
| 672px to 1311px | The tree and the table. A file shows its details in place of the table, with a button that goes back. |
| Narrower than 672px | One pane: a level of the tree, or the details. A search shows the matches as a list, with the path under each name. |

Don't put the details below the table: how far down they start depends on the number of rows, and they are soon out of view.

## Left out

- **Dragging.** It fits here, with [`movable`](/components/TreeView#moving-nodes) on the tree. A `move` event can call `apply` too.
- **Checkboxes in the tree.** A tree that picks one resource and also has checkboxes shows two selections in one row. Keep them for a tree whose only job is choosing, such as the files of a backup.
