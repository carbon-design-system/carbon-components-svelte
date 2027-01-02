<script>
  /**
   * The files of a project, from a list of paths. It's a `TreeView`, and
   * takes its other props: `editable`, `movable`, `multiselect`,
   * `searchText`, `virtualize` and more.
   * @extendProps {"../TreeView/TreeView.svelte"} TreeViewProps<import("../TreeView/TreeView.svelte").TreeNode<string>>
   * @slot {{ node: import("../TreeView/TreeView.svelte").TreeNode<string> }} menu - The actions of a file or folder, as `ContextMenuOption`s. Adds a button at the end of each row, and opens on a right-click and Shift+F10.
   * @event {import("../TreeView/TreeView.svelte").TreeNode<string> & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }} select - The user selected a file or folder.
   * @event {import("../TreeView/TreeView.svelte").TreeNode<string> & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }} toggle - The user opened or closed a folder.
   * @event {import("../TreeView/TreeView.svelte").TreeNode<string> & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }} focus - A file or folder got focus.
   * @event {import("../TreeView/TreeView.svelte").TreeNode<string> & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }} check - The user checked or unchecked a file or folder.
   * @event {import("../TreeView/TreeView.svelte").TreeViewExpandedChange<string>} toggle:change - `expandedIds` changed.
   * @event {import("../TreeView/TreeView.svelte").TreeViewSelectionChange<string>} select:change - `selectedIds` changed.
   * @event {import("../TreeView/TreeView.svelte").TreeViewCheckChange<string>} check:change - `checkedIds` changed.
   * @event {import("../TreeView/TreeView.svelte").TreeViewRename<string>} rename - The user renamed a file or folder. Change `paths` to match.
   * @event {import("../TreeView/TreeView.svelte").TreeViewAdd<string>} add - The user named a new file or folder. Add it to `paths`.
   * @event {import("../TreeView/TreeView.svelte").TreeViewDelete<string>} delete - The user deleted a file or folder. Remove it from `paths`.
   * @event {import("../TreeView/TreeView.svelte").TreeViewMove<string>} move - A file or folder was dropped or pasted. Change `paths` to match.
   * @event {import("../TreeView/TreeView.svelte").TreeViewMoveRefused<string>} move:refused - A file or folder was dropped or pasted where it can't go.
   */

  /**
   * Specify the paths of the files, in any order. Folders come from them. End
   * a path with a slash for a folder with nothing in it, or, with
   * `loadChildren`, one that loads when it opens.
   * @type {ReadonlyArray<string>}
   */
  export let paths = [];

  /**
   * Specify what changed, by path: a letter at the end of the row, and on a
   * closed folder the number of changed files in it. A deleted file has a row
   * while `paths` has it.
   * @type {Readonly<Record<string, "added" | "modified" | "deleted" | "conflict">>}
   */
  export let changes = {};

  /**
   * Specify the number of problems in a file, by path. A closed folder shows
   * the sum of the files in it.
   * @type {Readonly<Record<string, number>>}
   */
  export let problems = {};

  /**
   * Set to `false` to give each folder a row of its own. By default, a folder
   * that only holds another folder shares its row, as in "internal / writer".
   */
  export let joinFolders = true;

  /**
   * Specify the icon of a file or folder. Without one, it's a document or a
   * folder.
   * @type {undefined | ((path: string, isFolder: boolean) => import("../utils/icon-component.js").IconComponent | undefined)}
   */
  export let getIcon = undefined;

  /**
   * Specify the size of the rows
   * @type {"default" | "compact" | "sm" | "xs"}
   */
  export let size = "compact";

  /**
   * Set the path of the active file. Only one can be active.
   * @type {string}
   * @bindable writable
   */
  export let activeId = "";

  /**
   * Set the paths to be selected.
   * @type {ReadonlyArray<string>}
   * @bindable writable
   */
  export let selectedIds = [];

  /**
   * Set the paths of the open folders. A shared row has the path of its last
   * folder. Open folders stay open when they are renamed or moved.
   * @type {ReadonlyArray<string>}
   * @bindable writable
   */
  export let expandedIds = [];

  /**
   * The paths that are checked with `selectionMode="checkbox"`
   * @type {ReadonlyArray<string>}
   * @bindable writable
   */
  export let checkedIds = [];

  /**
   * The match for `searchText` the reader is at. Set it to go to another one.
   * @type {string | null}
   * @bindable writable
   */
  export let currentMatchId = null;

  /**
   * The paths that match `searchText`, from top to bottom.
   * @type {ReadonlyArray<string>}
   * @bindable readonly
   */
  export let matchIds = [];

  /**
   * Obtain a reference to the scrolling element, with `virtualize`.
   * @type {null | HTMLUListElement}
   * @bindable readonly
   */
  export let scrollContainerRef = null;

  /**
   * Load the children of a folder without files when it opens, a page at a
   * time. The nodes need an `id`, their path, and a `text`.
   * @type {import("../TreeView/TreeView.svelte").TreeViewProps<import("../TreeView/TreeView.svelte").TreeNode<string>>["loadChildren"]}
   */
  export let loadChildren = undefined;

  /**
   * Specify what screen readers hear for the letter of a change
   * @type {(change: "added" | "modified" | "deleted" | "conflict") => string}
   */
  export let changeText = (change) => change;

  /**
   * Specify what screen readers hear for the changed files in a closed folder.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let changesInsideText = (count, locale) =>
    `${count.toLocaleString(locale)} changed`;

  /**
   * Specify what screen readers hear for the number of problems.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let problemsText = (count, locale) =>
    count === 1 ? "1 problem" : `${count.toLocaleString(locale)} problems`;

  /**
   * Specify what screen readers hear for the problems in a closed folder.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let problemsInsideText = (count, locale) =>
    count === 1
      ? "1 problem inside"
      : `${count.toLocaleString(locale)} problems inside`;

  /**
   * Specify the text to search for, as in `TreeView`. A closed folder then
   * shows only how many matches it has inside.
   * @type {string}
   */
  export let searchText = "";

  import { setContext } from "svelte";
  import Tag from "../Tag/Tag.svelte";
  import TreeView from "../TreeView/TreeView.svelte";
  import { TREE_MENU_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinDocument from "../icons/Document.svelte";
  import BuiltinFolder from "../icons/Folder.svelte";
  import {
    countByFolder,
    newPath,
    parentPath,
    toFileTree,
  } from "../utils/file-tree.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();

  const { Document = BuiltinDocument, Folder = BuiltinFolder } =
    getIconContext();

  const LETTERS = {
    added: "A",
    modified: "M",
    deleted: "D",
    conflict: "U",
  };

  /** @type {TreeView} */
  let treeView;

  // `TreeView` can't tell from a slot that is passed on.
  /** @type {boolean} */
  const hasMenu = Boolean($$slots.menu);
  setContext(TREE_MENU_CONTEXT_KEY, hasMenu);

  /** Programmatically open all folders */
  export function expandAll() {
    treeView.expandAll();
  }

  /** Programmatically close all folders */
  export function collapseAll() {
    treeView.collapseAll();
  }

  /**
   * Programmatically show a file or folder: opens the folders it is in,
   * selects it and focuses it.
   * @type {(path: string, options?: { expand?: boolean; select?: boolean; focus?: boolean }) => void}
   */
  export function showNode(path, options) {
    treeView.showNode(rowOf(path), options);
  }

  /**
   * Programmatically start renaming a file or folder. Needs `editable`.
   * @type {(path: string) => void}
   */
  export function editNode(path) {
    treeView.editNode(rowOf(path));
  }

  /**
   * Programmatically start adding a file to a folder, or at the top with
   * `null`: opens a field for the name, then fires `add`. Pass
   * `{ nodes: [] }` for a folder; `add` then has it in `node`.
   * @type {(path: string | null, fields?: Record<string, unknown>) => void}
   */
  export function addNode(path, fields = {}) {
    treeView.addNode(path === null ? null : rowOf(path), {
      icon: fields.nodes ? Folder : Document,
      ...fields,
    });
  }

  /**
   * Programmatically delete a file or folder: fires `delete`.
   * @type {(path: string) => Promise<void>}
   */
  export function deleteNode(path) {
    return treeView.deleteNode(rowOf(path));
  }

  /**
   * Programmatically move a file or folder into another folder, or to the top
   * with `null`: fires `move`. Resolves to `false` when it can't go there.
   * Needs `movable`.
   * @type {(path: string, folder: string | null) => Promise<boolean>}
   */
  export function moveNode(path, folder) {
    return treeView.moveNode(
      rowOf(path),
      folder === null ? null : rowOf(folder),
    );
  }

  /**
   * Programmatically open a dialog to pick the folder a file goes to. Needs
   * `movable`.
   * @type {(path: string) => void}
   */
  export function openMoveDialog(path) {
    treeView.openMoveDialog(rowOf(path));
  }

  /**
   * Programmatically take back the last move, as Ctrl+Z does
   * @type {() => Promise<boolean>}
   */
  export function undoMove() {
    return treeView.undoMove();
  }

  /** Programmatically go to the next match of `searchText` */
  export function nextMatch() {
    treeView.nextMatch();
  }

  /** Programmatically go to the previous match of `searchText` */
  export function previousMatch() {
    treeView.previousMatch();
  }

  /**
   * @param {string} path
   * @param {boolean} isFolder
   */
  function iconOf(path, isFolder) {
    return getIcon?.(path, isFolder) ?? (isFolder ? Folder : Document);
  }

  /**
   * @param {ReadonlyArray<string>} paths
   * @param {boolean} joinFolders
   * @param {boolean} lazy
   * @param {typeof getIcon} _getIcon What the icons depend on
   * @returns {import("../utils/file-tree.js").FileTreeModel}
   */
  function toTree(paths, joinFolders, lazy, _getIcon) {
    return toFileTree(paths, { joinFolders, lazy, getIcon: iconOf });
  }

  $: tree = toTree(paths, joinFolders, Boolean(loadChildren), getIcon);

  /** @param {string} path */
  function rowOf(path) {
    return tree.joined.get(path) ?? path;
  }

  /**
   * Renames and moves that aren't in `paths` yet.
   * @type {Array<{ from: string; to: string }>}
   */
  let pending = [];

  /** @type {import("../utils/file-tree.js").FileTreeModel | undefined} */
  let prevTree;

  /**
   * The ids are paths, so they change with a name. Keeps what is open and
   * selected.
   * @param {import("../utils/file-tree.js").FileTreeModel} next
   */
  function followPaths(next) {
    const prev = prevTree;
    prevTree = next;
    if (!prev) return;

    const done = pending.filter(
      ({ from, to }) => next.has(to) && !next.has(from),
    );
    if (done.length > 0) {
      pending = pending.filter((change) => !done.includes(change));
      expandedIds = expandedIds.map((id) => newPath(id, done));
      selectedIds = selectedIds.map((id) => newPath(id, done));
      checkedIds = checkedIds.map((id) => newPath(id, done));
      activeId = newPath(activeId, done);
    }

    // A folder that got a row of its own, such as after a new file in it,
    // stays open.
    const open = new Set(expandedIds);
    for (const [joinedId, rowId] of prev.joined) {
      const id = newPath(joinedId, done);
      if (
        open.has(newPath(rowId, done)) &&
        next.has(id) &&
        !next.joined.has(id)
      ) {
        open.add(id);
      }
    }
    if (open.size > expandedIds.length) expandedIds = [...open];
  }

  // eslint-disable-next-line svelte/no-hidden-reactive-inputs -- only new paths change the ids
  $: followPaths(tree);

  /** @param {{ id: string; text: string }} detail */
  function followRename({ id, text }) {
    pending = [...pending, { from: id, to: parentPath(id) + text }];
  }

  /** @param {{ id: string; parentId: string | null }} detail */
  function followMove({ id, parentId }) {
    const name = id.slice(parentPath(id).length);
    pending = [
      ...pending,
      { from: id, to: parentId === null ? name : `${parentId}/${name}` },
    ];
  }

  /** @type {NonNullable<typeof loadChildren>} */
  async function loadFiles(node, page) {
    const result = await /** @type {NonNullable<typeof loadChildren>} */ (
      loadChildren
    )(node, page);
    return {
      ...result,
      nodes: result.nodes.map((node) => ({
        ...node,
        icon:
          node.icon ?? iconOf(node.id, Boolean(node.nodes || node.hasChildren)),
      })),
    };
  }

  /** @type {ReadonlyMap<string, number>} */
  const NONE = new Map();

  // With a search, the number on a closed folder is its matches.
  $: searching = searchText.trim() !== "";
  $: changedInside = searching
    ? NONE
    : countByFolder(Object.keys(changes).map((path) => [path, 1]));
  $: problemsInside = searching
    ? NONE
    : countByFolder(Object.entries(problems));

  /**
   * @param {string} path
   * @param {boolean | undefined} expanded
   * @param {Readonly<Record<string, number>>} problems
   * @param {ReadonlyMap<string, number>} problemsInside
   */
  function problemsOf(path, expanded, problems, problemsInside) {
    return problems[path] || (expanded ? 0 : (problemsInside.get(path) ?? 0));
  }
</script>

<TreeView
  {...$$restProps}
  bind:this={treeView}
  bind:activeId
  bind:selectedIds
  bind:expandedIds
  bind:checkedIds
  bind:currentMatchId
  bind:matchIds
  bind:scrollContainerRef
  {size}
  {searchText}
  class={["bx--file-tree", $$restProps.class].filter(Boolean).join(" ")}
  nodes={tree.nodes}
  loadChildren={loadChildren && loadFiles}
  on:select
  on:toggle
  on:toggle:change
  on:focus
  on:select:change
  on:check
  on:check:change
  on:rename={(event) => followRename(event.detail)}
  on:rename
  on:add
  on:delete
  on:move={(event) => followMove(event.detail)}
  on:move
  on:move:refused
>
  <svelte:fragment slot="badgeChildren" let:node
    >{@const problemCount = problemsOf(
      node.id,
      node.expanded,
      problems,
      problemsInside,
    )}{#if problemCount > 0}
      <Tag count type="red" size="xs" class="bx--file-tree__problems">
        <span aria-hidden="true"
          >{problemCount.toLocaleString($localeContext.locale)}</span
        ><span class:bx--visually-hidden={true}
          >, {problems[node.id]
            ? problemsText(problemCount, $localeContext.locale)
            : problemsInsideText(problemCount, $localeContext.locale)}</span
        >
      </Tag>
    {/if}{#if changes[node.id]}
      <span
        class:bx--file-tree__change={true}
        class:bx--file-tree__change--added={changes[node.id] === "added"}
        class:bx--file-tree__change--modified={changes[node.id] === "modified"}
        class:bx--file-tree__change--conflict={changes[node.id] === "conflict"}
        aria-hidden="true">{LETTERS[changes[node.id]]}</span
      ><span class:bx--visually-hidden={true}
        >, {changeText(changes[node.id])}</span
      >
    {:else if !node.expanded && (changedInside.get(node.id) ?? 0) > 0}
      <span class:bx--file-tree__change={true} aria-hidden="true"
        >{(changedInside.get(node.id) ?? 0).toLocaleString(
          $localeContext.locale,
        )}</span
      ><span class:bx--visually-hidden={true}
        >, {changesInsideText(
          changedInside.get(node.id) ?? 0,
          $localeContext.locale,
        )}</span
      >
    {/if}</svelte:fragment
  >
  <svelte:fragment slot="menu" let:node>
    <slot name="menu" {node} />
  </svelte:fragment>
</TreeView>
