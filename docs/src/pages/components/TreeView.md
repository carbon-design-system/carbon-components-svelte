---
components: ["TreeView", "TreeViewSkeleton"]
description: A tree view displays hierarchical data in a collapsible structure, with node selection, expansion, icons, and virtualization for large trees.
---

<script>
  import { TreeView, TreeViewSkeleton } from "carbon-components-svelte";
</script>

## Basic

Create a basic tree view using the `nodes` prop. Each node needs a unique id and display text; icons, disabled state, and nested children are optional.

By default, only one node is selected at a time. For multiple selection, see Multi-select ([Node](#node), [Shallow](#shallow), [Deep](#deep)).

<FileSource src="/framed/TreeView/TreeView" />

For the files of a project, [FileTree](/components/FileTree) makes the nodes from a list of paths. Need columns, or controls such as links and menus in each row? Use [TreeViewGrid](/components/TreeViewGrid).

The tree is one tab stop: the selected node, or the first one while none is selected or it is inside a collapsed parent. Arrow keys move focus between visible rows, skipping disabled rows and rows under collapsed parents.

| Key | Behavior |
| --- | -------- |
| <DocKbd label="Up" /> / <DocKbd label="Down" /> | Moves focus to the previous or next row. Selection does not change. |
| <DocKbd label="Right" /> | On a collapsed parent, expands it (fires `on:toggle`). On an expanded parent, moves focus to its first child. |
| <DocKbd label="Left" /> | On an expanded parent, collapses it. Otherwise moves focus to the parent row. |
| <DocKbd label="Home" /> / <DocKbd label="End" /> | Moves focus to the first or last row. |
| <DocKbd label="Enter" /> | Selects the row; on a parent, also expands or collapses it. In `selectionMode="checkbox"`, checks or unchecks the row instead. On a [link node](#links), follows the link. |
| <DocKbd label="Space" /> | Selects the row without expanding or collapsing it. In checkbox mode, checks or unchecks the row. |
| <DocKbd label="F2" /> | With `editable`, starts [renaming](#inline-editing) the focused row. |
| <DocKbd label="Enter" /> or <DocKbd label="Tab" />, in the name field | Saves the name. The focus goes to its row. |
| <DocKbd label="Escape" />, in the name field | Drops the change. |
| <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="X" /> | With `movable`, cuts the focused row to [move](#moving-nodes) it. <DocKbd label="Escape" /> forgets it. |
| <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="V" /> | Moves the row that was cut into the focused branch, or next to the focused row. |
| <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="Z" /> | With `movable`, takes back the last move. |
| <DocKbd label="Alt" /> + <DocKbd label="Up" /> / <DocKbd label="Down" /> | With `movable` and `ordered`, moves the focused row up or down in its branch. |
| <DocKbd label="Shift" /> + <DocKbd label="F10" /> | With a [row menu](#row-menu), opens it for the focused row. <DocKbd label="Tab" /> goes to the row's button. |
| <DocKbd label="F8" /> | Moves focus to the next node with a failed or caution [status](#status); on a closed branch, to the first one in the state it shows. <DocKbd label="Shift" /> + <DocKbd label="F8" /> goes back. |
| <DocKbd label="F3" />, or <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="G" /> | During a [search](#search), goes to the next match. With <DocKbd label="Shift" />, goes to the previous one. |
| Letters | Moves focus to the next row whose text starts with the typed characters. Repeating one letter cycles through rows that start with it. The typed text resets after a short pause. |

In a right-to-left layout, <DocKbd label="Left" /> and <DocKbd label="Right" /> swap, and a collapsed caret points left, toward where its children indent. See [LayoutDirection](/components/LayoutDirection#treeview).

With `multiselect`, these keys also change the selection. A row's unit depends on `multiselectMode`; see [Multi-select](#multi-select).

| Key | Behavior |
| --- | -------- |
| <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="Space" /> | Toggles the focused row's unit, as <DocKbd label="Ctrl" /> + click does. |
| <DocKbd label="Shift" /> + <DocKbd label="Space" /> | Selects the range from the anchor to the focused row, as <DocKbd label="Shift" /> + click does. |
| <DocKbd label="Shift" /> + <DocKbd label="Up" /> / <DocKbd label="Down" /> | Moves focus to the previous or next row and toggles that row's unit. |
| <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="Shift" /> + <DocKbd label="Home" /> / <DocKbd label="End" /> | Adds every row from the focused row to the first or last row. |
| <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="A" /> | Adds every visible, non-disabled row. |

## Compact

Use the compact variant by setting `size` to `"compact"`.

<FileSource src="/framed/TreeView/TreeViewCompact" />

## Ghost

Set `variant` to `"ghost"` in a pane that has a background of its own, such as beside an editor. The rows show what is behind them, and hover and selection keep their fill. Parents that [stay in view](#parents-in-view) are filled with the background of the page, or of the `Layer` around the tree.

<FileSource src="/framed/TreeView/TreeViewGhost" />

## Hidden label

Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers.

<TreeView
  hideLabel
  labelText="Cloud Products"
  nodes={[
    { id: 0, text: "AI / Machine learning" },
    { id: 1, text: "Analytics" },
    { id: 2, text: "Databases" },
  ]}
/>

## Custom label

Use the `labelChildren` slot to provide custom label content instead of `labelText`.

<TreeView
  labelText=""
  nodes={[
    { id: 0, text: "AI / Machine learning" },
    { id: 1, text: "Analytics" },
    { id: 2, text: "Databases" },
  ]}
>
  <strong slot="labelChildren">Cloud Products</strong>
</TreeView>

## Initial state

Set the starting active and expanded nodes.

### Active node

Set the initial active node using `activeId`.

<FileSource src="/framed/TreeView/TreeViewActive" />

### Expanded nodes

Set initially expanded nodes using `expandedIds`.

<FileSource src="/framed/TreeView/TreeViewExpanded" />

## Nodes

Customize how nodes render.

### Icons

Add icons to nodes by defining an `icon` property with a Carbon Svelte icon component.

<FileSource src="/framed/TreeView/TreeViewIcons" />

### Badges

Show a count at the end of a row by defining a `badge` property, such as the number of items in a folder. Screen readers hear the badge after the node text. Set `badgeDescription` to give it words, such as "42 unread", or a translation; it defaults to the badge value.

<FileSource src="/framed/TreeView/TreeViewBadges" />

A badge can also be a short string, such as a source control status letter (`badge: "M"` with `badgeDescription: "Modified"`).

### Status

Set `status` on a node to one of the kinds of [IconIndicator](/components/IconIndicator). While a branch is closed, it shows the worst status inside it and how many nodes have it, such as "2 failed". Open, it leaves that to the rows that have the problem. "failed", "caution-major", "caution-minor" and "in-progress" rise, in this order.

<DocKbd label="F8" /> on a closed branch, or a press on its status, goes to the cause and opens what is in the way. Elsewhere it goes to the next problem. For a button that does the same, call `TreeView.nextProblem`.

A branch that loads its children on demand has nothing to count, so give it `holds`, such as `{ failed: 2 }`. `statusText` sets the words, and `statusInsideText` what screen readers hear for a closed branch.

Prefer one thing at the end of a row: a status, a badge or a checked count. In a narrow row the count goes away first, then the word of the status.

<FileSource src="/framed/TreeView/TreeViewStatus" />

### Status badges

Use the `badgeChildren` slot to show a status icon or a tag at the end of each row. It renders in the badge's place, with `let:node`, and replaces the `badge` and `status` properties. Screen readers hear the slot content after the node text, so set `hideLabel` on an `IconIndicator` instead of removing its label. Keep the content short and not interactive: a tree item can't contain a button or a link. A `Tag` on every row competes with the node text; save it for a few rows, such as a "New" item.

<FileSource src="/framed/TreeView/TreeViewBadgeStatus" />

### Links

Add links to leaf nodes by defining an `href` property. Link nodes render as `<a>` elements with `role="treeitem"`. When a link node is active, `aria-current="page"` is used. Disabled link nodes omit the `href` attribute. <DocKbd label="Enter" /> follows the link; <DocKbd label="Space" /> selects the node without navigating.

<FileSource src="/framed/TreeView/TreeViewLinks" />

### Custom (slot)

Customize node rendering using the default slot with the `let:node` directive. The node object provides:

| Property     | Description                                          |
| ------------ | ----------------------------------------------------- |
| id           | The node id.                                           |
| text         | The node text.                                         |
| expanded     | True when the node is expanded.                        |
| leaf         | True when the node does not have child nodes.          |
| disabled     | True when the node is disabled.                        |
| selected     | True when the node is selected.                        |
| checked      | True when the node is checked (`selectionMode="checkbox"`). |
| indeterminate | True when the node is partially checked (`selectionMode="checkbox"`). |

<FileSource src="/framed/TreeView/TreeViewSlot" />

### Checkbox

Set `selectionMode` to `"checkbox"` to render a checkbox on every node. Checking a branch checks its descendants, and a branch whose descendants are only partly checked renders indeterminate. Checkbox mode also works with [Virtualization](#virtualization).

Bind to `checkedIds` to read and set which nodes are checked. That is separate from `selectedIds`, which tracks row highlighting and is unused in checkbox mode. Bind to `indeterminateIds` to read which nodes are partially checked; it is derived from `checkedIds` and read-only, so writes are overwritten. Checkbox mode carries its own multi-selection, so [Multi-select](#multi-select) is ignored. Link nodes navigate instead of checking and render no checkbox.

<FileSource src="/framed/TreeView/TreeViewCheckbox" />

### Checkbox (large trees)

In a large tree, a dash on a closed branch doesn't say how much of it is checked. Set `showCheckedCount` to show "5 of 24" on each branch that is checked in part, and bind to `checkedCount` to show the same for the whole tree. Only nodes without children count. For a branch that isn't loaded, the tree uses the node's `count`. While the count shows, a `badge` with the same total goes away.

`checkedIds` lists every checked node, so it can't say "all of Frankfurt, also what is added later". Bind to `checkRules` to save that instead, and start from `{}`. The nearest rule at or above a node decides:

```js
// All of Frankfurt, without one file
checkRules = { frankfurt: true, "frankfurt/accounts/secrets.yaml": false };
```

A rule also holds for nodes that load later. With `checkRules`, `checkedIds` is derived and writes to it are overwritten.

Set `checkedOnly` to show only the checked nodes and their parents. A node that is cleared after that stays in view until `checkedOnly` is `false`, so a mistake is easy to undo. It can only show nodes that are loaded.

A branch whose files were all checked one by one looks the same as a branch that was checked as a whole, but only the second takes in files that are added later. This example says which one it is in words.

<FileSource src="/framed/TreeView/TreeViewCheckRules" />

### Checkbox (independent)

Set `checkMode` to `"node"` to check each node on its own. Parents and children no longer follow each other, and no node is indeterminate.

<FileSource src="/framed/TreeView/TreeViewCheckboxIndependent" />

### Checkbox (compact)

Combine `size="compact"` with `selectionMode="checkbox"`.

<FileSource src="/framed/TreeView/TreeViewCheckboxCompact" />

### Inline editing

Set `editable` to rename nodes in place. Press <DocKbd label="F2" /> or double-click a node to start editing. <DocKbd label="Enter" /> or <DocKbd label="Tab" /> commits the new name, as does clicking away from the input; <DocKbd label="Escape" /> restores the original name. A file's ending isn't selected at first, so typing replaces only what comes before it.

Nodes stay yours to manage: `rename` reports the node id, the committed text, and the previous text, and your handler applies it. An unchanged or empty name reports nothing. Give `detail.waitUntil` the promise of your request to show the new name at once, and the old one again if the request fails.

Use `validateName` to check a name while it is typed. The message it returns shows below the field, and <DocKbd label="Enter" /> doesn't commit. Clicking away then drops the change. It gets the node, its `parent` and its `siblings`, so it can refuse a name that is taken.

When only a part of a node's `text` is its name, as in "internal / writer", set `editText` to that part. The field then holds only the name, and `rename` reports it.

Set `editable` to `false` on a node to opt it out, as the first node here does. Disabled nodes and link nodes are never editable.

<FileSource src="/framed/TreeView/TreeViewInlineEditing" />

### Row menu

Fill the `menu` slot with `ContextMenuOption`s to give every row the same menu. It opens from a button at the end of the row, a right-click, or <DocKbd label="Shift" /> + <DocKbd label="F10" />. The button shows on hover, on focus and on the active row, and always on a touch screen. `let:node` is the row's node, so an option can be disabled or left out for some of them.

An option with a `shortcut` also runs from the keyboard, for the row with focus, without opening the menu. <DocKbd label="CMD" /> + <DocKbd label="Backspace" /> runs a `"Delete"` shortcut too. `menuText` translates the name of the button and the menu.

<FileSource src="/framed/TreeView/TreeViewMenu" />

### Adding and deleting

Call `TreeView.addNode` with a branch's id to open an empty field at its top, with the id of a node inside it for the same branch, or with `null` for the top level. `add` then reports the `parentId` and the new node, which has no `id` yet. Without a name, nothing is added and the focus goes back to where it was. `newNodeText` translates the name of the field.

Call `TreeView.deleteNode` to delete a node with everything inside it. `delete` reports its id, and the focus goes to the next row in the branch, the one before, or the branch.

Both work with `detail.waitUntil`: a new node keeps its field until the request ends, and a deleted one comes back if the request fails.

A tree changes in many small steps, so offer a way back rather than ask first. Here, the toast and <DocKbd label="CMD" /> or <DocKbd label="Ctrl" /> + <DocKbd label="Z" /> undo the last change. If a delete can't be undone, ask with a [danger modal](/components/Modal#danger) before you call `deleteNode`.

<FileSource src="/framed/TreeView/TreeViewAddDelete" />

### Moving nodes

Set `movable` to let the reader move nodes with everything inside them. Drag one with a mouse or a pen onto a branch, or onto a node inside it for the same branch. A closed branch opens when the pointer rests on it. <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + <DocKbd label="X" /> and <DocKbd label="V" /> do the same from the keyboard, and + <DocKbd label="Z" /> takes a move back.

`move` reports the node, its new `parentId` and `index`, and the place it left. The tree doesn't change `nodes`: pass the detail to `applyTreeMove`, or call `detail.waitUntil` with a promise when a server answers first. The focus then goes to the node in its new place.

A name that is taken, a disabled branch, and a branch inside the node itself are refused. `canMove` adds your own rules: return the reason, which shows next to the pointer. `move:refused` has it too, for a message after a paste.

`TreeView.openMoveDialog` opens a dialog with the branches of the tree, and says which of them can't take the node. Offer it in a [row menu](#row-menu): a finger scrolls the tree and doesn't drag, and a long tree is hard to drag through. `TreeView.cutNode`, `TreeView.pasteNode`, `TreeView.moveNode` and `TreeView.undoMove` do the rest from a menu or a toast.

<FileSource src="/framed/TreeView/TreeViewMove" />

#### In the reader's order

A node goes where its name is among its new siblings. When the order is the reader's own, as in a table of contents, set `ordered`. The top and bottom edge of a row then mean next to it, and a line shows the place. At the end of a branch, move the pointer sideways to leave it. <DocKbd label="Alt" /> + <DocKbd label="Up" /> or <DocKbd label="Down" /> moves the focused node by one.

<FileSource src="/framed/TreeView/TreeViewMoveOrdered" />

### Programmatic rename

Use `TreeView.editNode` to start an edit from elsewhere in the interface, such as a toolbar or context menu. A collapsed target expands into view first.

<FileSource src="/framed/TreeView/TreeViewEditNode" />

## Long names

A name too long for its row ends in an ellipsis. Its full text shows in a tooltip on keyboard focus, on hover and on tap, next to the tree when there's room and above the row when there isn't. <DocKbd label="Escape" /> closes it. To show more of every name at once, see [One branch on its own](#one-branch-on-its-own).

## Events

Use `on:select`, `on:toggle`, `on:check`, and `on:focus` for user-driven selection, expansion, checking, and focus. Each detail is the affected node after the gesture, with the same shape as the [Custom (slot)](#custom-slot) node. `on:check` fires only in `selectionMode="checkbox"`, when the checkbox itself is toggled; link nodes (which render no checkbox) fire `on:select` instead.

Use `on:toggle:change`, `on:select:change`, and `on:check:change` to track every expansion, selection, or check change from any source, including imperative methods and bound ids. Each detail includes the full set plus `added` and `removed` deltas (`on:check:change` also includes `indeterminateIds`). Aggregate events skip mount and no-op updates; bulk operations emit one event.

<FileSource src="/framed/TreeView/TreeViewEvents" />

## Narrow screens

On a phone, the rows of a tree are small targets, and each level takes room from the names. Set `levelsBelow` to show one level at a time below a [breakpoint](/components/Breakpoint), with rows of 48px. The tree shows at the breakpoint and above, and both share `activeId` and `expandedIds`, so the same branches are open after the phone turns.

A tap on a branch goes into it, and "Details" next to its name picks the branch itself. The button at the top goes back to the row it came from. From the third level on, a menu next to it lists every level above.

A tree with `multiselect` or checkboxes stays a tree, since its rows are compared across branches. Rows can't be renamed in a level, and a level isn't virtualized.

With the `menu` slot, each row has its menu button, and the branch whose children show has one after "Details". The menu opens only from its button there: its shortcuts and a right click need the tree.

Make this window narrower than 672px to see the levels.

<FileSource src="/framed/TreeView/TreeViewLevels" />

### Browser history

Going into a level doesn't add to the browser history. For a back gesture that goes up one level, add an entry on the `level` event and set `levelId` when the page goes back.

```svelte
<script>
  import { TreeView } from "carbon-components-svelte";

  export let nodes;

  let levelId;
</script>

<svelte:window on:popstate={({ state }) => (levelId = state?.levelId ?? null)} />

<TreeView
  {nodes}
  levelsBelow="md"
  bind:levelId
  on:level={({ detail }) => history.pushState({ levelId: detail.id }, "")}
/>
```

## Multi-select

Set `multiselect` to allow more than one selected row; `multiselectMode` controls the unit each gesture applies to.

For a selection that persists parent and child state instead of highlighting rows, see [Checkbox](#checkbox).

### Node

With the default `multiselectMode="node"`, each gesture applies to the clicked row only, not its children.

| Gesture | Behavior |
| ------- | -------- |
| Plain click | Replaces the selection with that row and sets the anchor used for the next range selection. |
| <DocKbd label="CMD" /> or <DocKbd label="Ctrl" /> + click | Toggles that row's unit: deselect (remove the whole unit from the selection) if it is already selected, add it otherwise. Other selected rows stay selected. The anchor updates to the row you clicked. |
| <DocKbd label="Shift" /> + click | Replaces the selection with all visible rows from the anchor through the clicked row, in tree order (only rows under expanded parents count; collapsed branches are not included). If no anchor exists yet, behavior matches a plain click. Holding <DocKbd label="Shift" /> together with <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> still applies range selection, not per-row toggle. |
| <DocKbd label="Shift" /> + <DocKbd label="Up" /> or <DocKbd label="Down" /> | Moves focus to the previous or next row and toggles that row's unit, as <DocKbd label="Ctrl" /> + click does. |

For selection that includes direct children or the full subtree on each gesture, see [Shallow](#shallow) and [Deep](#deep).

<FileSource src="/framed/TreeView/TreeViewMultiselectNode" />

### Shallow

With `multiselectMode="shallow"`, the same modifier keys apply, but each row acts as a **unit** of one parent plus its immediate non-disabled children (deeper descendants are not included).

| Gesture | Behavior |
| ------- | -------- |
| Plain click; <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + click | Adds or removes that whole shallow set. Toggle removes every id in that set when the clicked row was already part of the selection. |
| <DocKbd label="Shift" /> + click | Walks the visible rows between anchor and target as in [node mode](#node), then expands each of those rows to its shallow set and merges the results in order (duplicates omitted). |

<FileSource src="/framed/TreeView/TreeViewMultiselectShallow" />

### Deep

With `multiselectMode="deep"`, each row's unit is that node plus **all** non-disabled descendants recursively (full subtree). Disabled nodes are skipped, and subtrees under a disabled node are not traversed.

| Gesture | Behavior |
| ------- | -------- |
| Plain click; <DocKbd label="Ctrl" /> or <DocKbd label="CMD" /> + click | Uses that deep expansion for replace and toggle, respectively. |
| <DocKbd label="Shift" /> + click | Takes the visible range between anchor and target and unions each row's deep expansion the same way as in shallow mode. |

<FileSource src="/framed/TreeView/TreeViewMultiselectDeep" />

## Expand and collapse

Control expansion via props and imperative methods.

### Auto-collapse siblings

Enable `autoCollapse` to automatically collapse sibling nodes when expanding a node. When enabled, only one node at each level can be expanded at a time, creating an accordion-like behavior.

<FileSource src="/framed/TreeView/TreeViewAutoCollapse" />

### Expand all

Programmatically expand all nodes using `TreeView.expandAll()`.

<FileSource src="/framed/TreeView/TreeViewExpandAll" />

### Collapse all

Programmatically collapse all nodes using `TreeView.collapseAll()`.

<FileSource src="/framed/TreeView/TreeViewCollapseAll" />

### Expand a subset

Use `TreeView.expandNodes` to expand specific nodes based on a condition. Calling `expandNodes()` with no arguments expands all nodes.

<FileSource src="/framed/TreeView/TreeViewExpandNodes" />

### Collapse a subset

Use `TreeView.collapseNodes` to collapse specific nodes based on a condition. Calling `collapseNodes()` with no arguments collapses all nodes.

<FileSource src="/framed/TreeView/TreeViewCollapseNodes" />

## Node access

Programmatically reveal or query specific nodes by id.

### Show a node

Use `TreeView.showNode` to expand, select, and focus a specific node.

<FileSource src="/framed/TreeView/TreeViewShowNode" />

#### With options

Configure `TreeView.showNode` behavior using optional parameters. By default, all three actions occur (`expand`, `select`, `focus`), but you can disable any combination. This is useful for expanding nodes without selecting them, or selecting without expanding.

<FileSource src="/framed/TreeView/TreeViewShowNodeOptions" />

### One branch on its own

Bind `rootId` to show one branch as the first level, which gives deep names in a narrow panel the room of the levels above. Set it to `null` to show the whole tree again. The open branches and the selection stay as they are, and `showNode` for a node outside the branch shows the whole tree.

The command that sets it, and the path back, are yours. This example uses a button for the active node and a [Breadcrumb](/components/Breadcrumb) with `overflow="menu"`.

<FileSource src="/framed/TreeView/TreeViewRootId" />

### Node lookup

Use `TreeView.getNode` to resolve a node's text or metadata from its id, useful for a breadcrumb or detail pane driven by `activeId`. Unmatched ids return `null`.

Use `TreeView.getNodes` to resolve multiple ids at once, such as `selectedIds`. Unmatched ids are omitted from the result.

<FileSource src="/framed/TreeView/TreeViewGetNode" />

## Search

Set `searchText` to mark the nodes with that text in their name. The rest of the tree stays, so readers see what is around a match. To show only the matches, [filter the nodes](#filtering) instead.

Case and accents don't matter: "sao" finds "São Paulo". The first match from the active node becomes the current one, in `bind:currentMatchId`. Only the branches it is in open, and they close again when the reader goes to another match or clears the search. They are in `expandedIds` until then. A match that the reader selects keeps its branches open.

A closed branch shows how many matches it has inside. `matchesInsideText` translates what a screen reader hears for it. In a tree that [loads its branches](#lazy-loading) on demand, only the loaded nodes count.

The search field is yours. `bind:matchIds` has every match, and `TreeView.nextMatch` and `TreeView.previousMatch` step through them, with [SearchMatches](/components/SearchMatches) for the count and the buttons. In the example, <DocKbd label="Enter" /> and <DocKbd label="Shift" /> + <DocKbd label="Enter" /> do so from the field, <DocKbd label="Down" /> goes to the match in the tree, and <DocKbd label="Escape" /> goes back to the field.

<FileSource src="/framed/TreeView/TreeViewSearch" />

With your own content in the default slot, mark the text yourself with `let:match`. It has the `range` of the match in the node's `text`, the number `inside` a closed branch, and whether it is the `current` one.

Give a long tree its own scroll container, or [virtualize](#virtualization) it, so that the field stays in view while the tree scrolls to a match.

For a tree next to a table and the details of one node, see [Resource explorer](/resource-explorer).

## Performance

Scale to large trees by loading, rendering, and measuring only what's needed.

### Lazy loading

Set `hasChildren` on a node whose children are on a server, and pass `loadChildren` to load them when the node opens. It gets the node and `{ offset, limit, signal }`, and returns `{ nodes, total }`. If `total` is more than `pageSize`, a "Show 50 more" row asks for the next page. If the promise rejects, a "Try again" row asks again.

While a node loads, placeholder rows keep its room. Set `count` on a node to keep room for that many children, so the rows below don't move when they arrive. Set `emptyText` on a node to say what is missing when it has no children.

Closing a node aborts the `signal` of its request, and opening it asks again. Pass a `translateWithId` to translate the texts.

<FileSource src="/framed/TreeView/TreeViewLoadChildren" />

The tree keeps the nodes it loads, so `nodes` doesn't change. After you rename, add or delete one on the server, call `reloadNode(id)` on the component to load its parent again.

### Lazy loading (top level)

Pass `loadNodes` in place of `nodes` to load the top level when the tree mounts. The tree shows a skeleton, then its nodes, an error with "Try again", or `emptyText`. Call `reloadNode()` without an id to load it again.

<FileSource src="/framed/TreeView/TreeViewLoadNodes" />

### Lazy loading (manual)

To keep the loaded nodes in your own `nodes`, leave out `loadChildren`. Expanding a node with `hasChildren` fires `toggle` as usual; the handler can fetch and assign `nodes` asynchronously.

While `hasChildren` is `true` and `nodes` is empty, the `childNodes` slot renders in place of the (empty) subtree, receiving the same `node` as the default slot. TreeView has no built-in concept of "loading" or "error" — the slot is generic, so you decide what to render (a spinner, an error message with retry, or nothing) based on whatever fields you put on the node yourself.

With `selectionMode="checkbox"`, a saved id in `checkedIds` can name a node that has not loaded yet. It stays in `checkedIds` while any `hasChildren` node is unloaded, and its row shows as checked once the node arrives. An id that matches no node after every parent has loaded is dropped.

With the default `checkMode="deep"`, unchecking a node that has not loaded, or one of its ancestors, also unchecks the saved ids under it. They leave `checkedIds` as soon as no other unloaded node could hold them, and at the latest when the node's children load.

<FileSource src="/framed/TreeView/TreeViewLazyLoad" />

### Virtualization

Virtualization renders only the rows currently visible in the scroll viewport, improving performance for large trees (for example, file trees and log explorers). Set `virtualize` to enable it. The tree still tracks the full `nodes` dataset; only the on-screen slice is mounted in the DOM.

Row height is fixed and comes from `size` (32px default, 24px compact). Rows do not grow to fit their content, so keep slot content to a single line. Pass `true` for defaults, or an object to customize:

| Field             | Default                       | Description                                                                 |
| ----------------- | ------------------------------ | --------------------------------------------------------------------------- |
| `containerHeight` | `maxVisibleRows * itemHeight` | Scroll viewport height. Pass a number (pixels) or a CSS string (`"80%"`, `"100%"`, `"calc(...)"`) when the parent sets height. |
| `maxVisibleRows`  | `10`                          | Rows visible at once when `containerHeight` is not set.                     |
| `overscan`        | `3`                           | Extra rows rendered above and below the viewport during scroll.             |

`expandAll` and `expandedIds` only need expandable nodes (those with loaded `nodes` or `hasChildren: true`). Leaf ids in `expandedIds` are ignored for expansion.

<FileSource src="/framed/TreeView/TreeViewVirtualize" />

#### Parents in view

With `virtualize`, set `stickyParents` to keep the nearest parents of the first row at the top while the tree scrolls. `true` keeps three; a number changes that. One line above them counts the rest, and `levelsAboveText` translates it.

Press a parent to go to its row, or its caret to close the branch. The lines are copies for the pointer: with the keyboard, <DocKbd label="Left" /> goes to the parent, and the lines never cover the row with focus.

<FileSource src="/framed/TreeView/TreeViewStickyParents" />

#### With lazy loading

[`loadChildren`](#lazy-loading) works in a virtualized tree as it does elsewhere. To load children in the `toggle` event instead, combine `virtualize` with `hasChildren`. This example starts with the same project-folder roots as [Virtualization](#virtualization), but each subtree loads on demand (including nested folders). The virtualized path does not render the `childNodes` slot, so the demo inserts a temporary disabled "Loading…" child while the request is in flight, then replaces it with the fetched nodes.

<FileSource src="/framed/TreeView/TreeViewVirtualizeLazy" />

### Large and deep trees

The tree view is optimized to handle large datasets efficiently, as shown here with a large tree (1000+ nodes) and a deeply nested tree (100 levels deep).

<FileSource src="/framed/TreeView/TreeViewPerformance" />

### Unchanged reassignment

Reassigning `nodes` to the *same* array reference (the lazy-loading idiom's `node.nodes = children; nodes = nodes`, or any wrapper component or `$:` block that re-runs and hands back the same array) skips the update when nothing was actually mutated. Mutating a node before reassigning still triggers one, so the tree stays correct.

<FileSource src="/framed/TreeView/TreeViewUnchangedReassignment" />

## Data utilities

Transform and filter node data using standalone utility functions.

### Flat data

Convert flat data to a hierarchical structure using the `toHierarchy` utility.

<FileSource src="/framed/TreeView/TreeViewFlatArray" />

### Filtering

Filter nodes with the built-in helpers.

#### By text

Combine a search input with `filterTreeByText` to create an interactive searchable tree. Type to filter nodes by name (case-insensitive substring matching). By default, matching nodes and their ancestors are included to maintain valid tree structure.

<FileSource src="/framed/TreeView/TreeViewFilter" />

#### By ID

Use `filterTreeById` to filter nodes by their ID. Accepts either a single ID or an array of IDs. Click the buttons to filter by a single ID or multiple IDs. Matching nodes and their ancestors are included by default.

<FileSource src="/framed/TreeView/TreeViewFilterById" />

#### Custom predicate

Use `filterTreeNodes` with a predicate function to implement custom filtering logic. The example demonstrates filtering by file extension, filtering leaf nodes only, and using the `includeChildren` option to include all descendants of matching nodes. By default, matching nodes and their ancestors are included.

<FileSource src="/framed/TreeView/TreeViewFilterNodes" />

### JSON

Use `jsonToNodes` to show JSON, such as the payload of a request. Each node has `key`, `value` and `kind` to draw its row, and a JSONPath such as `$.shipment.containers[136]` as its `id`. Pass text rather than a parsed value to keep long numbers exactly as they are written. Text that isn't JSON throws a `SyntaxError`.

- **Long lists** are split into ranges of 100. Set `rangeSize` to change that, or `0` to turn it off.
- **Secrets** show dots when `isSecret(path, key)` returns `true`. The value isn't in the node, so a search doesn't find it, and `previous` marks it only when it is new.
- **Changes**: pass the nodes from before as `previous`. A node gets `changed`, which is `"new"` or `"changed"`, and a branch gets `changes`, the number of them inside. Items are compared by their index, so one added at the front of a list marks those after it too.

`nodeToJson` writes a node back as JSON, to copy it. A secret stays dots.

In this example, a customer's endpoint refused a payload because one weight is text. Press "Send again" to see what changed in the corrected one. The colors need `css/syntax-tokens.css`.

<FileSource src="/framed/TreeView/TreeViewJson" />

## Skeleton

Show a loading state with `TreeViewSkeleton`. Match the tree's `size`, its `variant` and its number of top-level rows with `count`, and set `hideLabel` when the tree hides its label.

<TreeViewSkeleton count={5} />
