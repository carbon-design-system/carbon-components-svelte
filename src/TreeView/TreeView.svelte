<script context="module">
  import { deepEqual } from "../utils/deep-equal.js";
  import {
    appendPage,
    branchRowId,
    mergeBranches,
    ROOT_BRANCH,
  } from "../utils/tree-branches.js";
  import {
    fingerprintTree,
    matchesFingerprint,
  } from "../utils/tree-fingerprint.js";
  import { isTypeaheadKey } from "../utils/typeahead.js";
  import { TREE_ROW_ID_ATTR, treeRowIdSelector } from "./tree-row-id.js";

  /** @param {Element} node */
  function isUnderCollapsedSubtree(node) {
    return Boolean(node.closest("ul.bx--tree-node--hidden"));
  }

  /**
   * Creates a TreeWalker instance for keyboard navigation.
   * @param {Element} root
   * @returns {TreeWalker} A TreeWalker configured to navigate tree nodes
   */
  function createTreeWalkerInstance(root) {
    return document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (node) => {
        if (!(node instanceof Element)) return NodeFilter.FILTER_SKIP;
        if (
          node.matches(
            ".bx--tree-node--disabled, .bx--tree-node--hidden, .bx--tree-node--placeholder, .bx--tree-node--empty",
          )
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        // Link rows render `role="treeitem"` on `<a class="bx--tree-node">`
        // inside `<li role="none">`, so we can't constrain by tag name.
        if (node.matches(".bx--tree-node")) {
          // Children stay mounted under a hidden subtree `ul`; skip so Arrow keys
          // follow visible rows only (same as when branches were unmounted).
          if (isUnderCollapsedSubtree(node)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_SKIP;
      },
    });
  }

  /**
   * Sentinel parent id for top-level roots in
   * `cachedParentIdById` / `cachedChildIdsByParentId`.
   * Symbol so it cannot collide with a real `Node["id"]`.
   */
  const ROOT_PARENT_ID = Symbol("tree-view-root-parent");

  /**
   * Pre-order flatten of every node via an explicit stack.
   * @template {{ id: string | number; nodes?: any[] }} TNode
   * @param {ReadonlyArray<TNode>} nodes
   * @returns {Array<TNode>}
   */
  function traverse(nodes) {
    const out = [];
    /** @type {TNode[]} */
    const stack = [];
    for (let i = nodes.length - 1; i >= 0; i--) {
      stack.push(nodes[i]);
    }
    while (stack.length > 0) {
      const node = /** @type {TNode} */ (stack.pop());
      out.push(node);
      if (Array.isArray(node.nodes) && node.nodes.length > 0) {
        for (let i = node.nodes.length - 1; i >= 0; i--) {
          stack.push(node.nodes[i]);
        }
      }
    }
    return out;
  }

  /**
   * Like `traverse`, but only into expanded nodes.
   * Used for Shift+Click range selection over visible rows.
   * @template {{ id: string | number; nodes?: any[] }} TNode
   * @param {ReadonlyArray<TNode>} nodes
   * @param {Set<string | number>} expandedIdsSet
   * @returns {Array<TNode>}
   */
  function traverseVisible(nodes, expandedIdsSet) {
    const out = [];
    /** @type {Array<{ list: ReadonlyArray<TNode>; index: number }>} */
    const stack = [{ list: nodes, index: 0 }];
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      if (frame.index >= frame.list.length) {
        stack.pop();
        continue;
      }
      const node = frame.list[frame.index++];
      out.push(node);
      if (
        Array.isArray(node.nodes) &&
        node.nodes.length > 0 &&
        expandedIdsSet.has(node.id)
      ) {
        stack.push({ list: node.nodes, index: 0 });
      }
    }
    return out;
  }

  /**
   * Build node, parent, and child-id maps in one walk.
   * Leaves the flat array to `ensureFlatIndex`.
   * @template {{ id: string | number; nodes?: any[] }} TNode
   * @param {ReadonlyArray<TNode>} nodes
   * @returns {{
   *   nodeMap: Map<TNode["id"], TNode>,
   *   parentIdById: Map<TNode["id"], TNode["id"] | typeof ROOT_PARENT_ID>,
   *   childIdsByParentId: Map<TNode["id"] | typeof ROOT_PARENT_ID, Array<TNode["id"]>>,
   * }}
   */
  function buildTreeMaps(nodes) {
    /** @type {Map<TNode["id"], TNode>} */
    const nodeMap = new Map();
    /** @type {Map<TNode["id"], TNode["id"] | typeof ROOT_PARENT_ID>} */
    const parentIdById = new Map();
    /** @type {Map<TNode["id"] | typeof ROOT_PARENT_ID, Array<TNode["id"]>>} */
    const childIdsByParentId = new Map();

    const rootIds = [];
    for (const node of nodes) {
      rootIds.push(node.id);
    }
    childIdsByParentId.set(ROOT_PARENT_ID, rootIds);

    /** @type {Array<{ node: TNode; parentId: TNode["id"] | typeof ROOT_PARENT_ID }>} */
    const stack = [];
    for (let i = nodes.length - 1; i >= 0; i--) {
      stack.push({ node: nodes[i], parentId: ROOT_PARENT_ID });
    }
    while (stack.length > 0) {
      const { node, parentId } = /** @type {(typeof stack)[number]} */ (
        stack.pop()
      );
      nodeMap.set(node.id, node);
      parentIdById.set(node.id, parentId);
      if (Array.isArray(node.nodes) && node.nodes.length > 0) {
        const childIds = [];
        for (const child of node.nodes) {
          childIds.push(child.id);
        }
        childIdsByParentId.set(node.id, childIds);
        for (let i = node.nodes.length - 1; i >= 0; i--) {
          stack.push({ node: node.nodes[i], parentId: node.id });
        }
      }
    }

    return { nodeMap, parentIdById, childIdsByParentId };
  }

  /**
   * Whether `nextNodes` is value-equal to `prevNodes` at every depth via
   * nodes that are each a DIFFERENT object reference from their
   * counterpart — the shape a rebuilt-from-equal-config prop or a `$:`
   * derivation that re-runs for an unrelated reason produces.
   *
   * If any node at any depth is the SAME object reference as before, it may
   * have been mutated in place — the documented lazy-load idiom
   * (`node.nodes = children; nodes = nodes`) and `nodes = [...nodes]` after
   * mutating an entry both keep sharing node objects — so this returns
   * `false` and the caller redoes the work from scratch. No snapshot is
   * kept, so it is never stale at the top level.
   * @template {{ id: string | number; nodes?: any[] }} TNode
   * @param {ReadonlyArray<TNode>} prevNodes
   * @param {ReadonlyArray<TNode>} nextNodes
   * @returns {boolean}
   */
  function sameTreeDifferentObjects(prevNodes, nextNodes) {
    if (prevNodes.length !== nextNodes.length) return false;

    for (let i = 0; i < prevNodes.length; i++) {
      /** @type {Record<string, any>} */
      const prev = prevNodes[i];
      /** @type {Record<string, any>} */
      const next = nextNodes[i];
      // Same reference: might have been mutated in place, can't trust it.
      if (prev === next) return false;

      for (const key of Object.keys(next)) {
        if (key === "nodes") continue;
        if (!(key in prev) || !deepEqual(prev[key], next[key])) return false;
      }
      for (const key of Object.keys(prev)) {
        if (key === "nodes" || key in next) continue;
        return false;
      }

      const prevChildren = Array.isArray(prev.nodes) ? prev.nodes : [];
      const nextChildren = Array.isArray(next.nodes) ? next.nodes : [];
      if (prevChildren.length === 0 && nextChildren.length === 0) continue;
      if (!sameTreeDifferentObjects(prevChildren, nextChildren)) return false;
    }

    return true;
  }

  /**
   * Ancestor ids from forest root to the parent of `id`.
   * Omits `id`. Empty for top-level roots and unknown ids.
   * @template {string | number} Id
   * @param {Id} id
   * @param {Map<Id, Id | typeof ROOT_PARENT_ID> | null} parentIdById
   * @returns {Id[]}
   */
  function getAncestorIds(id, parentIdById) {
    if (!parentIdById) return [];
    /** @type {Id[]} */
    const ancestors = [];
    let parentId = parentIdById.get(id);
    while (parentId != null && parentId !== ROOT_PARENT_ID) {
      ancestors.push(/** @type {Id} */ (parentId));
      parentId = parentIdById.get(/** @type {Id} */ (parentId));
    }
    ancestors.reverse();
    return ancestors;
  }

  /**
   * IDs to select for multiselect expansion from `node` (non-disabled only).
   * Disabled nodes are omitted; subtrees under a disabled node are not traversed.
   * @template {{ id: string | number; disabled?: boolean; nodes?: any[] }} TNode
   * @param {TNode} node
   * @param {"node" | "shallow" | "deep"} mode
   * @returns {Array<string | number>}
   */
  function multiselectExpansionIds(node, mode) {
    if (node.disabled) return [];
    if (mode === "node") {
      return [node.id];
    }
    if (mode === "shallow") {
      const out = [node.id];
      if (!Array.isArray(node.nodes)) return out;
      for (const c of node.nodes) {
        if (!c.disabled) out.push(c.id);
      }
      return out;
    }
    /** @type {Array<string | number>} */
    const out = [];
    /** @param {TNode} n */
    function walkDeep(n) {
      if (n.disabled) return;
      out.push(n.id);
      if (!Array.isArray(n.nodes)) return;
      for (const c of n.nodes) walkDeep(c);
    }
    walkDeep(node);
    return out;
  }

  /** Tabindex anchor: the focused row, else the selected one, when it is
   * currently mounted and enabled; otherwise the first enabled row in the
   * window.
   * @param {unknown} virtualConfig
   * @param {unknown} virtualIndex
   * @param {{ visibleItems: Array<{ node: { id: string | number; disabled?: boolean } }> } | null | undefined} virtualData
   * @param {string | number | undefined} virtualFocusedId
   * @param {string | number | undefined} virtualSelectedId
   * @returns {string | number | undefined}
   */
  function resolveVirtualTabAnchorId(
    virtualConfig,
    virtualIndex,
    virtualData,
    virtualFocusedId,
    virtualSelectedId,
  ) {
    if (!virtualConfig || !virtualIndex || !virtualData) return undefined;
    const visible = virtualData.visibleItems;
    for (const id of [virtualFocusedId, virtualSelectedId]) {
      if (id === undefined || id === "" || id === null) continue;
      for (const row of visible) {
        if (row.node.id === id && !row.node.disabled) return id;
      }
    }
    for (const row of visible) {
      if (!row.node.disabled) return row.node.id;
    }
    return undefined;
  }

  /**
   * The selected row nearest the top, with the active one first. Rows inside a
   * closed branch aren't in the index.
   * @param {{ findIndexById: (id: any) => number; getRowAt: (index: number) => { node: { id: string | number; disabled?: boolean } } | null } | null} virtualIndex
   * @param {string | number} activeId
   * @param {ReadonlyArray<string | number>} selectedIds
   * @returns {string | number | undefined}
   */
  function resolveVirtualSelectedId(virtualIndex, activeId, selectedIds) {
    if (!virtualIndex) return undefined;
    for (const ids of [[activeId], selectedIds]) {
      const indexes = ids
        .map((id) => virtualIndex.findIndexById(id))
        .filter((index) => index >= 0)
        .sort((a, b) => a - b);
      for (const index of indexes) {
        const node = virtualIndex.getRowAt(index)?.node;
        if (node && !node.disabled) return node.id;
      }
    }
    return undefined;
  }
</script>

<script>
  /** @template {TreeNode<any>} [Node=TreeNode<any>] */

  /**
   * The kinds of `IconIndicator`.
   * @typedef {"failed" | "caution-major" | "caution-minor" | "undefined" | "succeeded" | "normal" | "in-progress" | "incomplete" | "not-started" | "pending" | "unknown" | "informative"} TreeNodeStatus
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeNode
   * @property {Id} id
   * @property {any} text
   * @property {any} [icon]
   * @property {boolean} [disabled] - Whether the node is disabled
   * @property {string} [href] - Optional URL the node links to
   * @property {string} [target] - Optional link target (e.g., "_blank")
   * @property {string | number} [badge] - Optional count or short value shown at the row's trailing edge (e.g., the number of items in a folder)
   * @property {string} [badgeDescription] - Text screen readers hear for the badge, after the node text (e.g., "4 items"). Defaults to the badge value
   * @property {TreeNodeStatus | (string & {}) | object} [status] - Status, a kind of `IconIndicator`, shown as an icon and a word at the row's trailing edge. While a branch is closed, it shows the worst of "failed", "caution-major", "caution-minor" and "in-progress" inside it, and how many. Other values are ignored
   * @property {Partial<Record<TreeNodeStatus, number>>} [holds] - The number of nodes with each status inside a branch whose children aren't loaded
   * @property {boolean} [hasChildren] - Whether the node has children that have not been loaded yet. Renders an expander even without a `nodes` array; expanding fires `toggle` so children can be loaded lazily.
   * @property {number} [count] - With `loadChildren`, the number of children the node will load, if known. The node keeps room for them while they load, so the rows below don't move
   * @property {string} [emptyText] - With `loadChildren`, the text for a node that turns out to have no children (e.g., "No backups yet")
   * @property {boolean} [editable] - Whether the node can be renamed inline. Defaults to the tree-level `editable` value; set `false` to opt a single node out.
   * @property {TreeNode<Id>[]} [nodes]
   */

  /**
   * @typedef {object} TreeViewPage
   * @property {number} offset - The number of nodes already loaded
   * @property {number} limit - The most nodes to return, from `pageSize`
   * @property {AbortSignal} signal - Aborted when the branch closes or the tree unmounts
   */

  /**
   * @template [Node=TreeNode<any>]
   * @typedef {object} TreeViewPageResult
   * @property {ReadonlyArray<Node>} nodes - The nodes of this page
   * @property {number} [total] - The number of nodes on all pages. Without it, this page is the last one
   */

  /**
   * @typedef {"loadFailed" | "tryAgain" | "loading" | "loadingMore" | "showMore" | "itemsLeft" | "empty" | "branchEmpty" | "branchLoaded" | "branchLoadFailed" | "treeLoadFailed" | "checkedCount" | "checkedCountMore" | "checkedCountLabel" | "moveTo" | "moveCancel" | "moveCanceled" | "moveRefused" | "moveDisabled" | "moveIntoItself" | "moveInsideItself" | "moveNameTaken" | "moved" | "moveUndone" | "cut" | "cutMessage" | "moveHeading" | "movePick" | "moveGoes" | "moveHere" | "moveTaken" | "moveBlocked" | "moveBranches" | "moveSubmit" | "moveCancelButton"} TreeViewTranslationId
   */

  /**
   * @typedef {object} TreeViewTranslationParams
   * @property {number} [count] - For `loadingMore`, `showMore` and `itemsLeft`
   * @property {string} [name] - For `branchLoaded`, `branchLoadFailed`, `branchEmpty` and `treeLoadFailed`, the text of the node, or the label of the tree. For `cutMessage`, `moveHeading`, `moved` and the reasons a move is refused, the node that moves
   * @property {string} [parent] - For `moveTo`, `moveGoes`, `moved` and `moveUndone`, the branch a node goes to, or the label of the tree
   * @property {number} [loaded] - For `branchLoaded`, the number of nodes loaded
   * @property {number} [total] - For `branchLoaded`, the number of nodes in all. For `checkedCount` and `checkedCountMore`, the number of nodes in the branch
   * @property {number} [checked] - For `checkedCount` and `checkedCountMore`, how many of them are checked
   * @property {string} [value] - For `checkedCountLabel`, the count as the row shows it (e.g., "5 of 24")
   */

  /**
   * @typedef {object} TreeViewCheckedCount
   * @property {number} checked - The number of checked nodes
   * @property {number} total - The number of nodes in all
   * @property {boolean} known - `false` when a branch that isn't loaded has no `count`, so there are more nodes than `total`
   */

  /**
   * @typedef {object} ShowNodeOptions
   * @property {boolean} [expand] - Whether to expand the node and its ancestors (default: true)
   * @property {boolean} [select] - Whether to select the node (default: true)
   * @property {boolean} [focus] - Whether to focus the node (default: true)
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewExpandedChange
   * @property {ReadonlyArray<Id>} expandedIds - The full set of expanded node ids after the change
   * @property {Array<Id>} added - Node ids expanded since the previous change
   * @property {Array<Id>} removed - Node ids collapsed since the previous change
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewSelectionChange
   * @property {ReadonlyArray<Id>} selectedIds - The full set of selected node ids after the change
   * @property {Array<Id>} added - Node ids selected since the previous change
   * @property {Array<Id>} removed - Node ids deselected since the previous change
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewCheckChange
   * @property {ReadonlyArray<Id>} checkedIds - The full set of checked node ids after the change
   * @property {Array<Id>} added - Node ids checked since the previous change
   * @property {Array<Id>} removed - Node ids unchecked since the previous change
   * @property {ReadonlyArray<Id>} indeterminateIds - The partially checked node ids after the change
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewRename
   * @property {Id} id - Id of the renamed node
   * @property {string} text - The committed text, trimmed
   * @property {string} previousText - The text before the edit
   * @property {(promise: Promise<unknown>) => void} waitUntil - Shows the new name while the promise is pending, and puts the old one back when it rejects. Call it before the handler returns.
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewAdd
   * @property {Id | null} parentId - Id of the branch the node belongs to, or `null` for the top level
   * @property {{ text: string; [key: string]: any }} node - The new name, trimmed, and the fields passed to `addNode`. It has no `id` yet.
   * @property {(promise: Promise<unknown>) => void} waitUntil - Keeps the field while the promise is pending, and takes it away when it rejects. Call it before the handler returns.
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewDelete
   * @property {Id} id - Id of the node to delete, along with everything inside it
   * @property {(promise: Promise<unknown>) => void} waitUntil - Hides the node while the promise is pending, and puts it back when it rejects. Call it before the handler returns.
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewMove
   * @property {Id} id - Id of the node that moves, along with everything inside it
   * @property {Id | null} parentId - Id of the branch it goes to, or `null` for the top level
   * @property {number} index - Its place among the other children of that branch
   * @property {{ parentId: Id | null; index: number }} from - The place it leaves
   * @property {boolean} undo - `true` when the reader takes back an earlier move
   * @property {(promise: Promise<unknown>) => void} waitUntil - Waits with the message and the focus until the promise settles. Call it before the handler returns, when `nodes` changes later.
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeViewMoveRefused
   * @property {Id} id - Id of the node that stays
   * @property {Id | null} parentId - Id of the branch it can't go to, or `null` for the top level
   * @property {string} reason - Why, in words, such as what `canMove` returned
   */

  /**
   * @template [Node=TreeNode<any>]
   * @typedef {object} TreeViewNameContext
   * @property {Node | null} node - The node to rename, or `null` for a new one
   * @property {Node | null} parent - Its branch, or `null` at the top level
   * @property {ReadonlyArray<Node>} siblings - The other nodes in that branch
   */

  /**
   * @typedef {object} TreeViewMatch
   * @property {[start: number, end: number] | null} range - Where the match is in the node's text, or `null` without one
   * @property {number} inside - The number of matches inside a closed branch, otherwise `0`
   * @property {boolean} current - `true` for the match in `currentMatchId`
   */

  /**
   * @slot {{ node: Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; }; match: TreeViewMatch | null }}
   * @slot {{ node: Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; } }} childNodes
   * @slot {{ node: Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; } }} badgeChildren - Render each node's badge, such as a status `IconIndicator` or a `Tag`, at the row's trailing edge. Replaces the `badge` and `status` fields. The content is part of the node's accessible name; it must not be interactive.
   * @slot {{ node: Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; } }} menu - The actions of a node, as `ContextMenuOption`s. Adds a button at the end of each row, and opens on a right-click and Shift+F10. An option's `shortcut` also runs it for the row with focus.
   */

  /**
   * @event select
   * @type {Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }}
   */

  /**
   * @event toggle
   * @type {Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }}
   */

  /**
   * @event toggle:change
   * @type {TreeViewExpandedChange<Node["id"]>}
   */

  /**
   * @event focus
   * @type {Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }}
   */

  /**
   * @event select:change
   * @type {TreeViewSelectionChange<Node["id"]>}
   */

  /**
   * @event check
   * @type {Node & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean }}
   */

  /**
   * @event check:change
   * @type {TreeViewCheckChange<Node["id"]>}
   */

  /**
   * @event rename
   * @type {TreeViewRename<Node["id"]>}
   */

  /**
   * @event add
   * @type {TreeViewAdd<Node["id"]>}
   */

  /**
   * @event delete
   * @type {TreeViewDelete<Node["id"]>}
   */

  /**
   * @event move - A node was dropped or pasted. Change `nodes`, for example with `applyTreeMove`.
   * @type {TreeViewMove<Node["id"]>}
   */

  /**
   * @event move:refused - A node was dropped or pasted where it can't go.
   * @type {TreeViewMoveRefused<Node["id"]>}
   */

  /**
   * @event level - Going into a branch or back up, with `levelsBelow`. `id` is the branch whose children show, or `null` at the top.
   * @type {{ id: Node["id"] | null }}
   */

  /**
   * Provide an array of nodes to render.
   * @type {ReadonlyArray<Node>}
   */
  export let nodes = [];

  /**
   * Set the current active node id.
   * Only one node can be active.
   * @type {Node["id"]}
   * @bindable writable
   */
  export let activeId = "";

  /**
   * Set the node ids to be selected.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable writable
   */
  export let selectedIds = [];

  /**
   * Show one branch on its own: its node becomes the first row, at the
   * first level. `null` shows the whole tree. The node expands when the
   * value changes. `expandedIds` and the selection of other nodes stay.
   * `showNode` resets it to `null` for a node outside the branch.
   * @type {Node["id"] | null}
   * @bindable writable
   */
  export let rootId = null;

  /**
   * Specify the word for a status. With a `count`, it follows the number of
   * nodes inside a closed branch, as in "3 failed".
   * @type {(status: TreeNodeStatus, count?: number) => string}
   */
  export let statusText = (status, count) => {
    const word = {
      failed: "failed",
      "caution-major": "major caution",
      "caution-minor": "minor caution",
      undefined: "undefined",
      succeeded: "succeeded",
      normal: "normal",
      "in-progress": "running",
      incomplete: "incomplete",
      "not-started": "not started",
      pending: "pending",
      unknown: "unknown",
      informative: "information",
    }[status];
    return count === undefined ? word[0].toUpperCase() + word.slice(1) : word;
  };

  /**
   * Specify what screen readers hear for the statuses inside a closed branch
   * @type {(statuses: string) => string}
   */
  export let statusInsideText = (statuses) => `${statuses} inside`;

  /**
   * Set the node ids to be expanded.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable writable
   */
  export let expandedIds = [];

  /**
   * Specify the TreeView size.
   * Also accepts Carbon v11's `"sm"` (`"default"`, 32px) and `"xs"`
   * (`"compact"`, 24px).
   * @type {"default" | "compact" | "sm" | "xs"}
   */
  export let size = "default";

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Set an id for the tree element.
   * The label, node label, subtree, and checkbox ids derive from it,
   * for example `{id}-label` and `{id}-{node.id}-subtree`.
   */
  export let id = useId("tree-view");

  /**
   * Set to `true` to automatically collapse sibling nodes when expanding a node.
   * When enabled, only one node at each level can be expanded at a time.
   */
  export let autoCollapse = false;

  /**
   * Set to `true` to enable multi-select mode.
   * Supports Ctrl/Cmd+Click (toggle) and Shift+Click (range select).
   */
  export let multiselect = false;

  /**
   * When `multiselect` is true, `multiselectMode` controls how many nodes a selection gesture includes:
   * - `'node'`: only the clicked/active node (default)
   * - `'shallow'`: the node plus its direct non-disabled children
   * - `'deep'`: the node plus all non-disabled descendants
   * @type {'node' | 'shallow' | 'deep'}
   */
  export let multiselectMode = "node";

  /**
   * Set to `true` to rename nodes inline.
   * F2 or a double-click starts an edit; Enter, Tab and blur commit it, Escape cancels.
   * Set `editable` to `false` on a node to opt it out.
   */
  export let editable = false;

  /**
   * Check a name while it is typed. Return a message to show below the field
   * and not accept the name. Leaving the field then drops the change.
   * @type {((name: string, context: TreeViewNameContext<Node>) => string | null | undefined) | undefined}
   */
  export let validateName = undefined;

  /**
   * Specify the label of the name field for a new node.
   * @type {(parent: Node | null) => string}
   */
  export let newNodeText = (parent) =>
    parent?.text ? `New item in ${parent.text}` : "New item";

  /**
   * Set to `true` to let the reader move nodes: by dragging with a mouse or
   * a pen, or with Ctrl+X and Ctrl+V. Ctrl+Z takes a move back. On a Mac
   * it's Command. Handle `move` to change `nodes`.
   */
  export let movable = false;

  /**
   * Set to `true` when the order is the reader's own, such as in a menu or
   * a table of contents. A node then goes between two others, and Alt+Up and
   * Alt+Down move it by one. Otherwise it goes where its name is.
   */
  export let ordered = false;

  /**
   * Return `true` when a node can go into `parent`, or `null` for the top
   * level, and else the reason, which the reader sees. A name that's taken,
   * and a branch inside the node itself, are refused without it.
   * @type {((node: Node, parent: Node | null) => boolean | string) | undefined}
   * @example
   * ```svelte
   * <TreeView
   *   movable
   *   canMove={(node, parent) =>
   *     parent?.locked ? `${parent.text} is locked` : true}
   * />
   * ```
   */
  export let canMove = undefined;

  /**
   * Specify how a selection is presented.
   * `"checkbox"` renders a tri-state checkbox on every node and implies
   * multi-selection; `multiselect` and `multiselectMode` are ignored in that mode.
   * @type {"highlight" | "checkbox"}
   */
  export let selectionMode = "highlight";

  /**
   * In `selectionMode="checkbox"`, `checkMode` controls how far a check propagates:
   * - `'node'`: only the clicked node; parents and children never follow each other
   * - `'deep'`: the node plus all non-disabled descendants, with ancestors deriving
   *   an indeterminate state (default)
   * @type {'node' | 'deep'}
   */
  export let checkMode = "deep";

  /**
   * The node ids that are checked in `selectionMode="checkbox"`. Distinct from
   * `selectedIds`, which tracks row highlighting and is unused in checkbox mode.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable writable
   */
  export let checkedIds = [];

  /**
   * The node ids that are partially checked in `selectionMode="checkbox"`.
   * Derived from `checkedIds`; writes to this prop are overwritten.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable readonly
   */
  export let indeterminateIds = [];

  /**
   * What is checked with `checkMode="deep"`, as a short value to save: the
   * nearest rule at or above a node decides. All of a branch without one
   * node is `{ branch: true, node: false }`. A rule also holds for nodes
   * that are added or loaded later. Start from `{}`; `checkedIds` then
   * follows from the rules.
   * @type {undefined | Readonly<Record<string, boolean>>}
   * @bindable writable
   */
  export let checkRules = undefined;

  /**
   * Set to `true` to show how much of each partly checked branch is
   * checked, such as "5 of 24". It counts nodes without children, and uses
   * `count` for a branch that isn't loaded.
   */
  export let showCheckedCount = false;

  /**
   * How much of the whole tree is checked, counted as for `showCheckedCount`.
   * @type {TreeViewCheckedCount}
   * @bindable readonly
   */
  export let checkedCount = { checked: 0, total: 0, known: true };

  /**
   * Set to `true` to show only the nodes that are checked, and their
   * parents. A node that is cleared after that stays until this is `false`.
   */
  export let checkedOnly = false;

  /**
   * Mark the nodes with this in their `text`, without a change to the tree.
   * Case and accents don't matter. The first match from the active node
   * becomes the current one. Only its branch opens, and closes again after.
   */
  export let searchText = "";

  /**
   * The match the reader is at. Set it to go to another one.
   * @type {Node["id"] | null}
   * @bindable writable
   */
  export let currentMatchId = null;

  /**
   * The node ids that match `searchText`, from top to bottom.
   * Writes to this prop are overwritten.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable readonly
   */
  export let matchIds = [];

  /**
   * Specify the text screen readers hear for the number of matches at the
   * end of a closed branch.
   * @type {(count: number) => string}
   */
  export let matchesInsideText = (count) =>
    count === 1 ? "1 match inside" : `${count.toLocaleString()} matches inside`;

  /**
   * Enable virtualization for large trees. Virtualization renders only the
   * rows currently visible in the viewport, improving performance for large
   * datasets.
   *
   * Virtualization is opt-in. TreeView cannot tell from `nodes` alone whether
   * the tree will stay small or grow through expansion, so it does not
   * auto-enable based on row count. Set `virtualize={true}` to enable with
   * default settings, or pass a configuration object to customize. Leave
   * `undefined` for the default recursive rendering.
   *
   * Row height is derived from `size` (32px default, 24px compact).
   *
   * Collapsed subtrees mount lazily on first expansion and stay mounted.
   * Virtualization is per subtree. Enable it when a node may hold a large
   * child list.
   *
   * @type {undefined | boolean | {
   *   maxVisibleRows?: number,
   *   containerHeight?: number | string,
   *   overscan?: number,
   * }}
   */
  export let virtualize = undefined;

  /**
   * Specify the accessible name of a row's menu button, and of its menu
   * @type {(node: Node) => string}
   */
  export let menuText = (node) => `Actions for ${node.text}`;

  /**
   * Load the children of each node that has `hasChildren` and no `nodes`
   * when it opens, a page at a time. The tree shows the loading, failed,
   * long and empty states as rows of the branch, and keeps the nodes it
   * loads: `nodes` doesn't change. A rejected promise is a failed branch.
   * Without it, load children in the `toggle` event.
   * @type {undefined | ((node: Node, page: TreeViewPage) => Promise<TreeViewPageResult<Node>>)}
   */
  export let loadChildren = undefined;

  /**
   * Load the top level when the tree mounts, a page at a time, in place of
   * `nodes`.
   * @type {undefined | ((page: TreeViewPage) => Promise<TreeViewPageResult<Node>>)}
   */
  export let loadNodes = undefined;

  /** Specify how many nodes `loadChildren` and `loadNodes` ask for at a time */
  export let pageSize = 50;

  /**
   * Specify the text of a tree for which `loadNodes` finds no nodes, such
   * as "No resources yet". Defaults to the `empty` translation.
   * @type {string | undefined}
   */
  export let emptyText = undefined;

  /**
   * Override the texts of branches that load, of the checked counts and of moves. Unset, it uses
   * `setTranslateContext`, which receives the same id and `params`, then
   * English.
   * @type {(id: TreeViewTranslationId, params: TreeViewTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value =
          params[/** @type {keyof TreeViewTranslationParams} */ (key)];
        return typeof value === "number"
          ? value.toLocaleString("en-US")
          : (value ?? "");
      })
    );
  };

  /**
   * Default translation ids.
   * @type {{ loadFailed: "loadFailed"; tryAgain: "tryAgain"; loading: "loading"; loadingMore: "loadingMore"; showMore: "showMore"; itemsLeft: "itemsLeft"; empty: "empty"; branchEmpty: "branchEmpty"; branchLoaded: "branchLoaded"; branchLoadFailed: "branchLoadFailed"; treeLoadFailed: "treeLoadFailed"; checkedCount: "checkedCount"; checkedCountMore: "checkedCountMore"; checkedCountLabel: "checkedCountLabel"; moveTo: "moveTo"; moveCancel: "moveCancel"; moveCanceled: "moveCanceled"; moveRefused: "moveRefused"; moveDisabled: "moveDisabled"; moveIntoItself: "moveIntoItself"; moveInsideItself: "moveInsideItself"; moveNameTaken: "moveNameTaken"; moved: "moved"; moveUndone: "moveUndone"; cut: "cut"; cutMessage: "cutMessage"; moveHeading: "moveHeading"; movePick: "movePick"; moveGoes: "moveGoes"; moveHere: "moveHere"; moveTaken: "moveTaken"; moveBlocked: "moveBlocked"; moveBranches: "moveBranches"; moveSubmit: "moveSubmit"; moveCancelButton: "moveCancelButton" }}
   */
  export const translationIds = {
    loadFailed: "loadFailed",
    tryAgain: "tryAgain",
    loading: "loading",
    loadingMore: "loadingMore",
    showMore: "showMore",
    itemsLeft: "itemsLeft",
    empty: "empty",
    branchEmpty: "branchEmpty",
    branchLoaded: "branchLoaded",
    branchLoadFailed: "branchLoadFailed",
    treeLoadFailed: "treeLoadFailed",
    checkedCount: "checkedCount",
    checkedCountMore: "checkedCountMore",
    checkedCountLabel: "checkedCountLabel",
    moveTo: "moveTo",
    moveCancel: "moveCancel",
    moveCanceled: "moveCanceled",
    moveRefused: "moveRefused",
    moveDisabled: "moveDisabled",
    moveIntoItself: "moveIntoItself",
    moveInsideItself: "moveInsideItself",
    moveNameTaken: "moveNameTaken",
    moved: "moved",
    moveUndone: "moveUndone",
    cut: "cut",
    cutMessage: "cutMessage",
    moveHeading: "moveHeading",
    movePick: "movePick",
    moveGoes: "moveGoes",
    moveHere: "moveHere",
    moveTaken: "moveTaken",
    moveBlocked: "moveBlocked",
    moveBranches: "moveBranches",
    moveSubmit: "moveSubmit",
    moveCancelButton: "moveCancelButton",
  };

  /**
   * Keep the nearest parents of the first row at the top while the tree
   * scrolls. `true` keeps three, and a number changes that. One line above
   * them counts the rest. Needs `virtualize`.
   * @type {boolean | number}
   */
  export let stickyParents = false;

  /**
   * Specify the text for the parents that `stickyParents` has no room for
   * @type {(count: number) => string}
   */
  export let levelsAboveText = (count) =>
    `${count} ${count === 1 ? "level" : "levels"} above`;

  /**
   * Reference to the scrollable container when `virtualize` is enabled.
   * `null` otherwise.
   * @type {null | HTMLUListElement}
   * @bindable readonly
   */
  export let scrollContainerRef = null;

  /**
   * Show one level at a time below this breakpoint, with rows of 48px, a
   * button that goes back up and a menu of the levels above. The tree shows
   * at the breakpoint and above. A tree with `multiselect` or checkboxes
   * stays a tree, since its rows are compared across branches.
   * @type {"sm" | "md" | "lg" | "xlg" | "max" | undefined}
   */
  export let levelsBelow = undefined;

  /**
   * The branch whose children show while `levelsBelow` applies, or `null` for
   * the top. It starts at the level that holds the active node.
   * @type {Node["id"] | null | undefined}
   */
  export let levelId = undefined;

  /** Specify the label of the button that picks the branch whose children show */
  export let detailsText = "Details";

  /**
   * Specify the accessible name of the button that goes up one level.
   * @type {(name: string) => string}
   */
  export let backText = (name) => `Back to ${name}`;

  /** Specify the accessible name of the menu of the levels above */
  export let levelsText = "All levels above";

  /**
   * Programmatically expand all expandable nodes (those with loaded children
   * or `hasChildren: true`). Leaf ids are omitted — they do not affect
   * expansion.
   * @type {() => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => treeView.expandAll()}>Expand All</button>
   * ```
   */
  export function expandAll() {
    ensureFlatIndex();
    // Only expandable ids affect descent; leaf ids are no-ops and waste
    // memory on large trees.
    const expandableIds = [];
    for (const node of /** @type {Node[]} */ (cachedFlattenedNodes)) {
      if (isExpandableNode(node)) expandableIds.push(node.id);
    }
    searchOpenedIds.clear();
    expandedIdsSet = new Set(expandableIds);
    expandedIds = expandableIds;
    prevExpandedIds = expandedIds.slice();
  }

  /**
   * Programmatically collapse all nodes
   * @type {() => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => treeView.collapseAll()}>Collapse All</button>
   * ```
   */
  export function collapseAll() {
    searchOpenedIds.clear();
    expandedIdsSet.clear();
    expandedIds = [];
    prevExpandedIds = expandedIds.slice();
  }

  /**
   * Programmatically expand a subset of nodes.
   * Expands all nodes if no argument is provided.
   * Filter function should return `true` for nodes to expand. If not provided, expands all nodes.
   * @type {(filterNode?: (node: Node) => boolean) => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => treeView.expandNodes((node) => node.id.startsWith('folder-'))}>
   *   Expand Folders
   * </button>
   * ```
   */
  export function expandNodes(filterNode = () => true) {
    ensureFlatIndex();
    const nodesToExpand = /** @type {Node[]} */ (cachedFlattenedNodes).filter(
      (node) =>
        isExpandableNode(node) &&
        (filterNode(node) ||
          node.nodes?.some(
            (child) => filterNode(/** @type {Node} */ (child)) && child.nodes,
          )),
    );
    for (const node of nodesToExpand) {
      searchOpenedIds.delete(node.id);
      expandedIdsSet.add(node.id);
    }
    expandedIds = Array.from(expandedIdsSet);
    prevExpandedIds = expandedIds.slice();
  }

  /**
   * Programmatically collapse a subset of nodes.
   * Collapses all nodes if no argument is provided.
   * Filter function should return `true` for nodes to collapse. If not provided, collapses all nodes.
   * @type {(filterNode?: (node: Node) => boolean) => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => treeView.collapseNodes((node) => node.id.startsWith('folder-'))}>
   *   Collapse Folders
   * </button>
   * ```
   */
  export function collapseNodes(filterNode = () => true) {
    ensureFlatIndex();
    for (const node of /** @type {Node[]} */ (cachedFlattenedNodes)) {
      if (expandedIdsSet.has(node.id) && filterNode(node)) {
        expandedIdsSet.delete(node.id);
      }
    }
    expandedIds = Array.from(expandedIdsSet);
    prevExpandedIds = expandedIds.slice();
  }

  /**
   * Programmatically show a node by `id`.
   * By default, the matching node will be expanded, selected, and focused.
   * Use the options parameter to customize this behavior.
   * @type {(id: Node["id"], options?: ShowNodeOptions) => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => treeView.showNode('node-123')}>
   *   Show Node
   * </button>
   * <button on:click={() => treeView.showNode('node-123', { expand: false, focus: false })}>
   *   Show Node (No Expand/Focus)
   * </button>
   * ```
   */
  export function showNode(id, options = {}) {
    const { expand = true, select = true, focus = true } = options;
    // cachedNodeMap rebuilds only when `nodes` identity changes.
    // In-place mutations stay invisible until then.
    const targetNode = cachedNodeMap?.get(id);
    if (!targetNode) return;

    const ancestorIds = expand ? getAncestorIds(id, cachedParentIdById) : [];
    if (rootId !== null && id !== rootId) {
      const inBranch = getAncestorIds(id, cachedParentIdById).includes(rootId);
      if (!inBranch) {
        rootId = null;
        // The focus goes to `id`, not to the branch.
        if (focus) prevRootId = null;
      }
    }
    if (expand) {
      for (const ancestorId of ancestorIds) {
        expandedIdsSet.add(ancestorId);
      }
      expandedIds = Array.from(expandedIdsSet);
      prevExpandedIds = expandedIds.slice();
    }

    keepShown(id);

    if (select) {
      keepOpenTo(id);
      activeId = id;
      if (hasCheckRules) {
        setRule(targetNode, true);
      } else if (selectionMode === "checkbox") {
        setCheckedIds(
          toggleCheckboxNode(treeNodes, checkedIds, id, true, {
            cascade: checkMode !== "node",
          }),
        );
      } else if (isMultiselect && multiselectMode !== "node") {
        setSelectedIds(multiselectExpansionIds(targetNode, multiselectMode));
      } else {
        setSelectedIds([id]);
      }
    }

    if (levels) levelId = parentLevelOf(id);

    if (focus) {
      tick().then(async () => {
        if (levels) {
          await tick();
          levelsView?.focusRow(id);
          return;
        }
        if (virtualConfig && scrollContainerRef) {
          focusVirtualRowById(id);
          return;
        }
        const selector = treeRowIdSelector(id);
        /** @type {HTMLElement | null | undefined} */
        let target = ref?.querySelector(selector);
        for (let i = 0; !target && i < ancestorIds.length * 2 + 2; i++) {
          // eslint-disable-next-line no-await-in-loop -- each tick waits for the next reveal flush
          await tick();
          target = ref?.querySelector(selector);
        }
        target?.focus();
      });
    }
  }

  /**
   * Go to the next node with a "failed", "caution-major" or "caution-minor"
   * status, as F8 does, and open what is in the way. On a closed branch, it
   * goes to the first node in the state that the branch shows.
   * @type {() => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => treeView.nextProblem()}>Next problem</button>
   * ```
   */
  export function nextProblem() {
    goToProblem(1);
  }

  /**
   * Go to the previous node with a "failed", "caution-major" or
   * "caution-minor" status, as Shift+F8 does.
   * @type {() => void}
   */
  export function previousProblem() {
    goToProblem(-1);
  }

  /**
   * Programmatically start renaming a node by `id`.
   * Ancestors are expanded first so a collapsed target scrolls into view.
   * No-op if the node is disabled, links elsewhere, or opts out of `editable`,
   * and while `levelsBelow` shows one level.
   * @type {(id: Node["id"]) => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} editable {nodes} on:rename={rename} />
   * <button on:click={() => treeView.editNode('node-123')}>
   *   Rename Node
   * </button>
   * ```
   */
  export function editNode(id) {
    const node = getNode(id);
    if (levels || !isNodeEditable(node)) return;
    showNode(id, { focus: false });
    startEdit(node);
    if (virtualConfig) tick().then(() => scrollVirtualRowIntoView(id));
  }

  /**
   * Programmatically start adding a node: opens a name field at the top of
   * the branch with this `id`, or of the branch the node with this `id` is
   * in. `null` adds to the top level. The `add` event has the name.
   * `fields`, such as an `icon`, are part of the new node.
   * No-op while `levelsBelow` shows one level.
   * @type {(id: Node["id"] | null, fields?: Partial<Omit<Node, "id" | "text">>) => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} on:add={add} />
   * <button on:click={() => treeView.addNode(null)}>New item</button>
   * ```
   */
  export function addNode(id, fields = {}) {
    if (levels) return;
    const target = id === null ? null : getNode(id);
    if (id !== null && !target) return;
    let parentId = rootId;
    if (target) {
      const isBranch = Array.isArray(target.nodes) || target.hasChildren;
      parentId = isBranch ? target.id : parentIdOf(target.id);
    }
    const parent = parentId === null ? null : getNode(parentId);
    if (parent) {
      showNode(parent.id, { select: false, focus: false });
      expandNode(parent, true);
    }
    openEdit(DRAFT_ID, "");
    draft = {
      parentId,
      node: /** @type {Node} */ (
        /** @type {unknown} */ ({ ...fields, id: DRAFT_ID, text: "" })
      ),
      from: id,
    };
    keepShown(DRAFT_ID);
    renameLabel.set(newNodeText(parent));
    if (virtualConfig) tick().then(() => scrollVirtualRowIntoView(DRAFT_ID));
  }

  /**
   * Programmatically delete a node: fires `delete`, whose handler takes it
   * out of `nodes`, and moves the focus to the next row.
   * No-op if the node is disabled.
   * @type {(id: Node["id"]) => Promise<void>}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} on:delete={remove} />
   * <button on:click={() => treeView.deleteNode('node-123')}>Delete</button>
   * ```
   */
  export async function deleteNode(id) {
    const node = getNode(id);
    if (!node || node.disabled) return;
    const parentId = parentIdOf(id);
    const siblings = childrenOf(parentId);
    const index = siblings.findIndex((item) => item.id === id);
    const next =
      siblings.slice(index + 1).find((item) => !item.disabled) ??
      siblings
        .slice(0, index)
        .reverse()
        .find((item) => !item.disabled);
    const nextId = next ? next.id : parentId;
    const saved = sendEdit("delete", { id });
    if (saved) pendingDeletes = new Set(pendingDeletes).add(id);
    await tick();
    if (nextId !== null && !getNode(id) && holdsFocus()) focusRow(nextId);
    if (!saved) return;

    const deleted = await saved;
    const rest = new Set(pendingDeletes);
    rest.delete(id);
    pendingDeletes = rest;
    await tick();
    if (!deleted && holdsFocus()) focusRow(id);
  }

  /**
   * Programmatically move a node, such as from a menu: fires `move`, whose
   * handler changes `nodes`, and focuses the node in its new place. Without
   * an `index`, it goes where its name is, and with `ordered` to the end.
   * Resolves to `false` when it can't go there. Needs `movable`.
   * @type {(id: Node["id"], parentId: Node["id"] | null, index?: number) => Promise<boolean>}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} movable on:move={move} />
   * <button on:click={() => treeView.moveNode('node-123', 'folder-1')}>
   *   Move
   * </button>
   * ```
   */
  export function moveNode(id, parentId, index) {
    return moveView?.move(id, parentId, index) ?? Promise.resolve(false);
  }

  /**
   * Programmatically open a dialog with the branches of the tree, to pick
   * where a node goes. It's the way to move one on a touch screen, and in a
   * tree too long for a drag. Needs `movable`.
   * @type {(id: Node["id"]) => void}
   * @example
   * ```svelte
   * <ContextMenuOption
   *   labelText="Move to"
   *   on:click={() => treeView.openMoveDialog(node.id)}
   * />
   * ```
   */
  export function openMoveDialog(id) {
    moveView?.openDialog(id);
  }

  /**
   * Programmatically take back the last move, as Ctrl+Z does. Resolves to
   * `false` when there is none. Needs `movable`.
   * @type {() => Promise<boolean>}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} movable on:move={move} />
   * <button on:click={() => treeView.undoMove()}>Undo</button>
   * ```
   */
  export function undoMove() {
    return moveView?.undo() ?? Promise.resolve(false);
  }

  /**
   * Programmatically cut a node, as Ctrl+X does, for `pasteNode`. Needs
   * `movable`.
   * @type {(id: Node["id"]) => void}
   * @example
   * ```svelte
   * <ContextMenuOption
   *   labelText="Cut"
   *   on:click={() => treeView.cutNode(node.id)}
   * />
   * ```
   */
  export function cutNode(id) {
    moveView?.cut(id);
  }

  /**
   * Programmatically move the node that was cut into a branch, or next to a
   * node that isn't one, as Ctrl+V does. `null` is the top level. Resolves
   * to `false` when nothing moved. Needs `movable`.
   * @type {(id: Node["id"] | null) => Promise<boolean>}
   * @example
   * ```svelte
   * <ContextMenuOption
   *   labelText="Paste"
   *   on:click={() => treeView.pasteNode(node.id)}
   * />
   * ```
   */
  export function pasteNode(id) {
    return moveView?.paste(id) ?? Promise.resolve(false);
  }

  /**
   * Programmatically go to the next match of `searchText`, and from the last
   * one to the first.
   * @type {() => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} {searchText} />
   * <button on:click={() => treeView.nextMatch()}>Next match</button>
   * ```
   */
  export function nextMatch() {
    stepMatch(1);
  }

  /**
   * Programmatically go to the previous match of `searchText`, and from the
   * first one to the last.
   * @type {() => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} {searchText} />
   * <button on:click={() => treeView.previousMatch()}>Previous match</button>
   * ```
   */
  export function previousMatch() {
    stepMatch(-1);
  }

  /**
   * Look up a node by `id` without re-implementing tree traversal.
   * Returns `null` if no node with the given `id` exists.
   * @type {(id: Node["id"]) => Node | null}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => console.log(treeView.getNode('node-123'))}>
   *   Log Node
   * </button>
   * ```
   */
  export function getNode(id) {
    return cachedNodeMap?.get(id) ?? null;
  }

  /**
   * Look up multiple nodes by `id`. Ids without a matching node are omitted.
   * @type {(ids: ReadonlyArray<Node["id"]>) => Array<Node>}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} />
   * <button on:click={() => console.log(treeView.getNodes(selectedIds))}>
   *   Log Selected Nodes
   * </button>
   * ```
   */
  export function getNodes(ids) {
    return /** @type {Node[]} */ (
      ids.map((id) => cachedNodeMap?.get(id)).filter((node) => node)
    );
  }

  /**
   * Load a node's children again from the first page, such as after one was
   * renamed or deleted on the server. A closed node loads when it opens
   * next. Without an `id`, load the top level again.
   * Only nodes that `loadChildren` or `loadNodes` loaded are affected.
   * @type {(id?: Node["id"]) => void}
   * @example
   * ```svelte
   * <TreeView bind:this={treeView} {nodes} {loadChildren} />
   * <button on:click={() => treeView.reloadNode('logs')}>
   *   Refresh Logs
   * </button>
   * ```
   */
  export function reloadNode(id) {
    const key = id ?? ROOT_BRANCH;
    const branch = branches.get(key);
    if (!branch) return;
    jobs.get(key)?.abort();
    jobs.delete(key);
    // The known total keeps room for the rows that come back.
    const tree = virtualConfig ? scrollContainerRef : ref;
    const hadFocus = tree?.contains(document.activeElement);
    setBranch(key, { status: "loading", nodes: [], total: branch.total });
    loadBranch(key);
    if (!hadFocus || id === undefined) return;
    tick().then(() => {
      if (!tree?.contains(document.activeElement)) focusRow(id);
    });
  }

  import {
    afterUpdate,
    createEventDispatcher,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import { observeBreakpoint } from "../Breakpoint/breakpoint-observer.js";
  import { breakpoints } from "../Breakpoint/breakpoints.js";
  import { TYPEAHEAD_RESET_MS } from "../constants/timing.js";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { sameArrayItems, sameItemSet } from "../utils/array-set-ops.js";
  import { createDelayedSetter } from "../utils/delayed-setter.js";
  import { focusQuietly } from "../utils/focus.js";
  import { getScrollableAncestors } from "../utils/get-scrollable-ancestors.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import {
    getLayoutDirection,
    inlineKey,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { noop } from "../utils/noop.js";
  import { rangeSlice } from "../utils/range-slice.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { normalizeTreeViewSize } from "../utils/size-aliases.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import {
    dropUnsureRules,
    onlyNodes,
    ruleFor,
    setCheckRule,
    settleUnloadedRules,
    tallyChecks,
  } from "../utils/tree-check-rules.js";
  import {
    resolveCheckboxState,
    toggleCheckboxNode,
  } from "../utils/tree-checkbox-state.js";
  import { applyTreeEdits } from "../utils/tree-edits.js";
  import { searchTree } from "../utils/tree-search.js";
  import {
    countStatuses,
    findProblem,
    risingStatuses,
  } from "../utils/tree-status.js";
  import {
    getStickyParents,
    stickyLines,
  } from "../utils/tree-sticky-parents.js";
  import {
    createTreeVirtualIndex,
    isExpandableNode,
  } from "../utils/tree-virtual-index.js";
  import {
    DEFAULT_VIRTUAL_LIST_CONFIG,
    getVisibleRange,
    scrollHighlightedIntoView,
  } from "../utils/virtualize.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import TreeViewBranchRow from "./TreeViewBranchRow.svelte";
  import TreeViewMark from "./TreeViewMark.svelte";
  import TreeViewMenu from "./TreeViewMenu.svelte";
  import TreeViewNameTooltip from "./TreeViewNameTooltip.svelte";
  import TreeViewNodeList from "./TreeViewNodeList.svelte";
  import TreeViewNodeVirtual from "./TreeViewNodeVirtual.svelte";
  import TreeViewSkeleton from "./TreeViewSkeleton.svelte";
  import TreeViewStickyParents from "./TreeViewStickyParents.svelte";
  import { lazyTreeViewLevels } from "./lazy-tree-view-levels.js";
  import { lazyTreeViewMove } from "./lazy-tree-view-move.js";

  const dispatch = createEventDispatcher();
  const { ErrorFilled = BuiltinErrorFilled } = getIconContext();
  const translate = getTranslateContext();

  const defaultTranslations = {
    [translationIds.loadFailed]: "Load failed",
    [translationIds.tryAgain]: "Try again",
    [translationIds.loading]: "Loading",
    [translationIds.loadingMore]: "Loading {count} more",
    [translationIds.showMore]: "Show {count} more",
    [translationIds.itemsLeft]: "{count} left",
    [translationIds.empty]: "Empty",
    [translationIds.branchEmpty]: "{name} is empty",
    [translationIds.branchLoaded]: "{name}: {loaded} of {total} loaded",
    [translationIds.branchLoadFailed]: "{name}: couldn't load",
    [translationIds.treeLoadFailed]: "Couldn't load {name}",
    [translationIds.checkedCount]: "{checked} of {total}",
    [translationIds.checkedCountMore]: "{checked} of {total}+",
    [translationIds.checkedCountLabel]: "{value} checked",
    [translationIds.moveTo]: "to {parent}",
    [translationIds.moveCancel]: "Escape cancels",
    [translationIds.moveCanceled]: "Nothing moved",
    [translationIds.moveRefused]: "{name} can't go to {parent}",
    [translationIds.moveDisabled]: "{name} is disabled",
    [translationIds.moveIntoItself]: "{name} can't go into itself",
    [translationIds.moveInsideItself]: "{parent} is inside {name}",
    [translationIds.moveNameTaken]: "{name} is already there",
    [translationIds.moved]: "{name} moved to {parent}",
    [translationIds.moveUndone]: "{name} is back in {parent}",
    [translationIds.cut]: "Cut",
    [translationIds.cutMessage]: "{name} is cut. Paste it into a branch",
    [translationIds.moveHeading]: "Move {name}",
    [translationIds.movePick]: "Pick a branch.",
    [translationIds.moveGoes]: "Goes to {parent}.",
    [translationIds.moveHere]: "Now here",
    [translationIds.moveTaken]: "Name taken",
    [translationIds.moveBlocked]: "Can't go here",
    [translationIds.moveBranches]: "Branches",
    [translationIds.moveSubmit]: "Move",
    [translationIds.moveCancelButton]: "Cancel",
  };
  $: effectiveSize = normalizeTreeViewSize(size);

  /** @type {import("svelte/store").Writable<string>} */
  const treeId = writable(id);
  $: treeId.set(id);
  $: labelId = `${id}-label`;

  /** @type {import("svelte/store").Writable<boolean>} */
  const sharedMultiselect = writable(multiselect);
  /** @type {import("svelte/store").Writable<"highlight" | "checkbox">} */
  const sharedSelectionMode = writable(selectionMode);
  /** @type {import("svelte/store").Writable<boolean>} */
  const sharedEditable = writable(editable);
  /** @type {import("svelte/store").Writable<Node["id"] | null>} */
  const editingNodeId = writable(null);
  /** @type {import("svelte/store").Writable<string>} */
  const renameLabel = writable("");

  /** @type {import("svelte/store").Writable<Node["id"]>} */
  const activeNodeId = writable(activeId);
  /** @type {import("svelte/store").Writable<ReadonlyArray<Node["id"]>>} */
  const selectedNodeIds = writable(selectedIds);
  /** @type {import("svelte/store").Writable<ReadonlyArray<Node["id"]>>} */
  const expandedNodeIds = writable(expandedIds);
  /** @type {import("svelte/store").Writable<Set<Node["id"]>>} */
  const selectedIdSet = writable(new Set(selectedIds));
  /** @type {import("svelte/store").Writable<Set<Node["id"]>>} */
  const checkedIdSet = writable(new Set(checkedIds));
  /** @type {import("svelte/store").Writable<Set<Node["id"]>>} */
  const expandedIdSet = writable(new Set(expandedIds));
  /** @type {import("svelte/store").Writable<Set<Node["id"]>>} */
  const indeterminateIdSet = writable(new Set(indeterminateIds));

  /** @type {HTMLElement | null} */
  let ref = null;

  $: isCheckboxMode = selectionMode === "checkbox";
  // Checkbox mode is already multi-select; ignore highlight multiselect.
  $: isMultiselect = multiselect && !isCheckboxMode;

  /** While true (Ctrl/Cmd/Shift held), node labels use user-select: none for multiselect clicks. */
  let multiselectModifierActive = false;

  /** @param {KeyboardEvent | MouseEvent} event */
  function syncModifierFromEvent(event) {
    if (!isMultiselect) return;
    multiselectModifierActive =
      event.ctrlKey || event.metaKey || event.shiftKey;
  }

  function clearMultiselectModifierKeys() {
    multiselectModifierActive = false;
  }

  /** @param {Event} event */
  function handleMultiselectSelectStart(event) {
    if (isMultiselect && multiselectModifierActive) {
      event.preventDefault();
    }
  }

  function handleVisibilitychange() {
    if (document.visibilityState === "hidden") {
      clearMultiselectModifierKeys();
    }
  }

  /** @type {Array<() => void>} */
  let multiselectWindowUnlisteners = [];

  /** @param {boolean} want */
  function setMultiselectKeyListeners(want) {
    // The `$:` caller also runs during server rendering.
    if (typeof window === "undefined") return;
    if (want && multiselectWindowUnlisteners.length === 0) {
      multiselectWindowUnlisteners = [
        addPooledListener(
          "keydown",
          /** @type {(event: Event) => void} */ (syncModifierFromEvent),
          true,
        ),
        addPooledListener(
          "keyup",
          /** @type {(event: Event) => void} */ (syncModifierFromEvent),
          true,
        ),
        addPooledListener("blur", clearMultiselectModifierKeys),
      ];
      document.addEventListener("visibilitychange", handleVisibilitychange);
    } else if (!want && multiselectWindowUnlisteners.length > 0) {
      for (const unlisten of multiselectWindowUnlisteners) unlisten();
      multiselectWindowUnlisteners = [];
      document.removeEventListener("visibilitychange", handleVisibilitychange);
      multiselectModifierActive = false;
    }
  }

  $: setMultiselectKeyListeners(isMultiselect);

  /** @type {TreeWalker | null} */
  let treeWalker = null;
  /** Whether `levelsBelow` shows one level in place of the tree. */
  let levels = false;
  // The `<ul>` is a new one after `levelsBelow` or `virtualize` took its place.
  $: syncTreeWalker(ref);

  /** @param {null | HTMLElement} root */
  function syncTreeWalker(root) {
    if (root === (treeWalker?.root ?? null)) return;
    treeWalker = root && createTreeWalkerInstance(root);
  }

  /**
   * What `loadChildren` and `loadNodes` loaded, by node id.
   * @type {ReadonlyMap<import("../utils/tree-branches.js").BranchId, import("../utils/tree-branches.js").Branch>}
   */
  let branches = new Map(
    loadNodes
      ? [[ROOT_BRANCH, { status: "loading", nodes: [], total: 0 }]]
      : [],
  );

  /**
   * Requests on their way, by node id.
   * @type {Map<import("../utils/tree-branches.js").BranchId, AbortController>}
   */
  const jobs = new Map();

  /** @type {Map<import("../utils/tree-branches.js").BranchId, import("../utils/tree-branches.js").BranchView>} */
  const NO_VIEWS = new Map();
  $: loadsChildren = loadChildren !== undefined;
  let merged = mergeLoaded(
    nodes,
    branches,
    pageSize,
    loadChildren !== undefined,
  );
  $: merged = mergeLoaded(nodes, branches, pageSize, loadsChildren);
  $: ({ nodes: treeNodes, views } = merged);

  /** @type {import("svelte/store").Writable<Map<import("../utils/tree-branches.js").BranchId, import("../utils/tree-branches.js").BranchView>>} */
  const branchViews = writable(merged.views);
  $: branchViews.set(shownViews);

  /** @type {import("svelte/store").Writable<(id: TreeViewTranslationId, params: TreeViewTranslationParams) => string>} */
  const branchText = writable(translateWithId);
  $: branchText.set(translateWithId);

  const branchStatus = createAnnouncerChannel(
    () => scrollContainerRef ?? ref ?? levelsRef ?? topRef,
  );

  /**
   * The rows of the top level while `loadNodes` has none to show.
   * @type {HTMLElement | null}
   */
  let topRef = null;

  /**
   * @param {ReadonlyArray<Node>} nodes
   * @param {ReadonlyMap<import("../utils/tree-branches.js").BranchId, import("../utils/tree-branches.js").Branch>} branches
   * @param {number} pageSize
   * @param {boolean} loadsChildren
   */
  function mergeLoaded(nodes, branches, pageSize, loadsChildren) {
    if (!loadsChildren && branches.size === 0) {
      return { nodes, views: NO_VIEWS };
    }
    return mergeBranches(nodes, branches, pageSize, loadsChildren);
  }

  /**
   * @param {import("../utils/tree-branches.js").BranchId} id
   * @param {import("../utils/tree-branches.js").Branch | undefined} branch
   */
  function setBranch(id, branch) {
    const next = new Map(branches);
    if (branch) next.set(id, branch);
    else next.delete(id);
    branches = next;
  }

  /**
   * The branches a node is in. For a branch on its own, the ones above it,
   * which can be closed, don't count.
   * @param {Node["id"]} id
   */
  function shownAncestorIds(id) {
    const ids = getAncestorIds(id, cachedParentIdById);
    if (id === rootId) return [];
    return rootId === null ? ids : ids.slice(Math.max(ids.indexOf(rootId), 0));
  }

  /** @param {Node["id"]} id */
  function isInOpenBranch(id) {
    if (id === levelBranch?.id) return true;
    return [...shownAncestorIds(id), id].every((pathId) =>
      expandedIdsSet.has(pathId),
    );
  }

  /** @type {ReadonlyArray<Node> | null} */
  let syncedNodes = null;
  /** @type {ReadonlyArray<Node["id"]> | null} */
  let syncedExpandedIds = null;
  /** @type {Node["id"] | null} */
  let syncedRootId = null;
  /** @type {Node["id"] | undefined} */
  let syncedLevelId;

  /** Loads the branches that opened, and stops those that closed. */
  function syncBranches() {
    if (!loadChildren) return;
    if (
      syncedNodes === stableNodes &&
      syncedRootId === rootId &&
      syncedLevelId === levelBranch?.id &&
      syncedExpandedIds !== null &&
      sameArrayItems(expandedIds, syncedExpandedIds)
    ) {
      return;
    }
    syncedNodes = stableNodes;
    syncedRootId = rootId;
    syncedLevelId = levelBranch?.id;
    syncedExpandedIds = expandedIds.slice();

    for (const [id, job] of jobs) {
      if (id === ROOT_BRANCH || isInOpenBranch(id)) continue;
      job.abort();
      jobs.delete(id);
      const branch = branches.get(id);
      setBranch(
        id,
        branch && branch.nodes.length > 0
          ? { ...branch, status: "loaded" }
          : undefined,
      );
    }
    const openIds = levelBranch
      ? [...expandedIds, levelBranch.id]
      : expandedIds;
    for (const id of openIds) {
      // `views`, not the node: a new node's name field is a child already.
      if (branches.has(id) || !views.has(id)) continue;
      if (isInOpenBranch(id)) loadBranch(id);
    }
  }

  /**
   * Asks for the next page of a branch, or its first.
   * @param {import("../utils/tree-branches.js").BranchId} id
   */
  async function loadBranch(id) {
    if (jobs.has(id)) return;
    const node = id === ROOT_BRANCH ? undefined : cachedNodeMap?.get(id);
    const before = branches.get(id);
    const loaded = before?.nodes ?? [];
    const job = new AbortController();
    jobs.set(id, job);
    setBranch(id, {
      status: "loading",
      nodes: loaded,
      total: before?.total ?? 0,
      retry: before?.status === "failed" || before?.retry,
    });

    /** @type {import("../utils/tree-branches.js").Branch} */
    let branch;
    try {
      const page = {
        offset: loaded.length,
        limit: pageSize,
        signal: job.signal,
      };
      branch = appendPage(
        loaded,
        await (node ? loadChildren?.(node, page) : loadNodes?.(page)),
      );
    } catch {
      branch = {
        status: "failed",
        nodes: loaded,
        total: before?.total ?? 0,
      };
    }
    if (jobs.get(id) !== job) return;
    jobs.delete(id);
    await settleBranch(id, node, branch);
  }

  /**
   * Shows what a request brought: keeps the rows in view where they are,
   * moves focus off a row that went away, and says the result.
   * @param {import("../utils/tree-branches.js").BranchId} id
   * @param {Node | undefined} node
   * @param {import("../utils/tree-branches.js").Branch} branch
   */
  async function settleBranch(id, node, branch) {
    const active = document.activeElement;
    const hadFocus =
      active instanceof Element &&
      (active === topRef ||
        active.getAttribute(TREE_ROW_ID_ATTR) === branchRowId(id));
    const offset = branches.get(id)?.nodes.length ?? 0;
    const itemHeight = virtualConfig?.itemHeight ?? 0;
    const topIndex = itemHeight > 0 ? Math.floor(scrollTop / itemHeight) : 0;
    const topRow = topIndex > 0 ? virtualIndex?.getRowAt(topIndex) : null;

    setBranch(id, branch);
    await tick();

    if (topRow && !topRow.node.branchRow) {
      const index = virtualIndex?.findIndexById(topRow.node.id) ?? -1;
      if (index >= 0 && index !== topIndex) {
        virtualSetScrollTop(scrollTop + (index - topIndex) * itemHeight);
      }
    }

    const name = node ? String(node.text) : treeName;
    if (branch.status === "failed") {
      branchStatus.announce(
        translateWithId(node ? "branchLoadFailed" : "treeLoadFailed", { name }),
      );
      if (hadFocus && topRef) topRef.querySelector("button")?.focus();
      return;
    }
    branchStatus.announce(
      branch.nodes.length === 0
        ? translateWithId("branchEmpty", { name })
        : translateWithId("branchLoaded", {
            name,
            loaded: branch.nodes.length,
            total: branch.total,
          }),
    );
    if (!hadFocus) return;
    const first = branch.nodes.slice(offset).find((child) => !child.disabled);
    if (first) focusRow(first.id);
    else if (node) focusRow(node.id);
  }

  /**
   * Shows a node that isn't checked in a tree with `checkedOnly`.
   * @param {Node["id"]} id
   */
  function keepShown(id) {
    if (checkedOnly && !shownIds.has(id)) shownIds = new Set(shownIds).add(id);
  }

  /** @param {Node["id"]} id */
  function focusRow(id) {
    if (levels) {
      levelsView?.focusRow(id);
      return;
    }
    if (virtualConfig) {
      focusVirtualRowById(id);
      return;
    }
    const row = ref?.querySelector(treeRowIdSelector(id));
    if (!(row instanceof HTMLElement)) return;
    resetNodeTabIndices();
    setRovingTabStop(row);
    row.focus();
  }

  /** @param {import("../utils/tree-branches.js").BranchRow} row */
  function activateBranchRow(row) {
    if (row.branchRow !== "more" && row.branchRow !== "failed") return;
    loadBranch(row.branch === null ? ROOT_BRANCH : row.branch.id);
  }

  /** @param {import("../utils/tree-branches.js").BranchRow} row */
  function focusBranchRow(row) {
    if (virtualConfig) virtualFocusedId = row.id;
  }

  $: topView = views.get(ROOT_BRANCH);
  $: isTopEmpty = topView !== undefined && stableNodes.length === 0;
  $: topKind = topView?.rows[0]?.branchRow;
  $: topEmptyText = emptyText ?? $branchText("empty", {});
  $: treeName = labelText || $$restProps["aria-label"] || "";

  /**
   * `nodes`, but kept at the SAME reference across a "new but equal" update
   * (same tree by value, every node at every depth a different object) so
   * the markup and every derived block below skip their update entirely.
   * Reassigned to `nodes` on any real change, including one this can't
   * safely rule out (a node reused by reference, which may have been
   * mutated in place). See `sameTreeDifferentObjects`.
   * @type {ReadonlyArray<Node>}
   */
  let stableNodes = merged.nodes;

  /**
   * The `nodes` array `stableNodes` holds, or was copied from.
   * @type {ReadonlyArray<Node>}
   */
  let nodesSource = merged.nodes;

  /**
   * Snapshot of `stableNodes`, refreshed every time `stableNodes` is set.
   * See `fingerprintTree` / `matchesFingerprint`.
   * @type {ReturnType<typeof fingerprintTree>}
   */
  let stableNodesFingerprint = fingerprintTree(stableNodes);

  /** @type {ReadonlyArray<Node> | null} */
  let cachedNodes = null;
  /** @type {Array<Node> | null} */
  let cachedFlattenedNodes = null;
  /** @type {Map<Node["id"], Node> | null} */
  let cachedNodeMap = null;
  /** @type {Map<Node["id"], Node["id"] | typeof ROOT_PARENT_ID> | null} */
  let cachedParentIdById = null;
  /** @type {Map<Node["id"] | typeof ROOT_PARENT_ID, Array<Node["id"]>> | null} */
  let cachedChildIdsByParentId = null;

  /**
   * `String(node.id)` → `node.id`, built on first use. Row elements carry
   * the node id in `data-tree-row-id`, which the DOM stringifies; this
   * recovers numeric ids.
   * @type {Map<string, Node["id"]> | null}
   */
  let cachedIdByDomId = null;

  /**
   * The node id a row element renders, or `undefined` for an unknown row.
   * @param {Element} element
   * @returns {Node["id"] | undefined}
   */
  function nodeIdFromTreeItem(element) {
    if (cachedIdByDomId == null) {
      cachedIdByDomId = new Map();
      for (const id of cachedNodeMap?.keys() ?? []) {
        cachedIdByDomId.set(String(id), id);
      }
    }
    return cachedIdByDomId.get(element.getAttribute(TREE_ROW_ID_ATTR) ?? "");
  }

  /**
   * Finds sibling node IDs for a given node ID using the precomputed
   * parent/child-id caches (rebuilt alongside `cachedNodeMap` whenever
   * `nodes` changes identity). O(1) map lookups plus the sibling count,
   * instead of a fresh full-tree traversal per call.
   * @type {(id: Node["id"]) => Array<Node["id"]>}
   */
  function getCachedSiblingIds(id) {
    const parentId = cachedParentIdById?.get(id);
    const childIds = cachedChildIdsByParentId?.get(parentId);
    if (!childIds) return [];
    return childIds.filter((childId) => childId !== id);
  }

  /**
   * Build `cachedFlattenedNodes` when expand APIs need them. The `nodes`
   * reactive path only builds maps.
   */
  function ensureFlatIndex() {
    if (cachedFlattenedNodes != null) return;
    cachedFlattenedNodes = traverse(treeNodes);
  }

  /** @type {Node["id"] | null} */
  let anchorId = null;

  // Every `prev*` id array below is a copy, compared by contents: an id prop
  // mutated in place (`expandedIds.push(id); expandedIds = expandedIds`) is
  // the same array, so a reference check would never see it change.
  /** @type {Set<Node["id"]>} */
  let expandedIdsSet = new Set(expandedIds);
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevExpandedIds = expandedIds.slice();
  /** @type {Set<Node["id"]>} */
  let selectedIdsSet = new Set(selectedIds);
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevSelectedIds = selectedIds.slice();
  /** @type {Set<Node["id"]>} */
  let checkedIdsSet = new Set(checkedIds);
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevCheckedIds = checkedIds.slice();
  /** @type {Set<Node["id"]>} */
  let indeterminateIdsSet = new Set(indeterminateIds);
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevIndeterminateIds = indeterminateIds.slice();
  /** @type {Node["id"]} */
  let prevActiveIdPushed = activeId;
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevSelectedIdsPushed = selectedIds.slice();
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevExpandedIdsPushed = expandedIds.slice();

  /**
   * Re-derive the `expanded`/`selected`/`checked`/`indeterminate` flags from
   * the source-of-truth state at dispatch time. The `node` object passed by
   * the child components is computed reactively, so its flags still reflect
   * the pre-action state when a handler mutates
   * `selectedIds`/`checkedIds`/`expandedIds` and then dispatches synchronously.
   * @type {(node: Node) => Node & { expanded: boolean; selected: boolean; checked: boolean; indeterminate: boolean }}
   */
  function withLiveState(node) {
    return {
      ...node,
      expanded: expandedIdsSet.has(node.id),
      selected: selectedIdsSet.has(node.id),
      checked: checkedIdsSet.has(node.id),
      indeterminate: indeterminateIdsSet.has(node.id),
    };
  }

  /**
   * Reassign `selectedIds` and keep `selectedIdsSet` (used for O(1) lookups
   * in `withLiveState`) synchronously in sync. `selectedIdSet` is only
   * refreshed reactively (see below), which lags behind handlers that mutate
   * `selectedIds` and dispatch in the same synchronous call, so it can't be
   * used for `withLiveState`.
   * @type {(next: ReadonlyArray<Node["id"]>) => void}
   */
  function setSelectedIds(next) {
    selectedIds = next;
    selectedIdsSet = new Set(next);
    prevSelectedIds = next.slice();
  }

  /**
   * Checked ids that match no node while a lazy parent (`hasChildren`) has
   * not loaded its children. They may name nodes that are not loaded yet,
   * so they stay in `checkedIds` until their nodes arrive. With every
   * parent loaded, an unknown id is stale and none are returned.
   * @param {ReadonlyArray<Node["id"]>} ids
   * @param {Map<Node["id"], Node> | null} nodeMap
   * @returns {Array<Node["id"]>}
   */
  function unloadedCheckedIds(ids, nodeMap) {
    if (!nodeMap) return [];
    const unknown = [...new Set(ids)].filter((id) => !nodeMap.has(id));
    if (unknown.length === 0) return unknown;
    const checked = new Set(ids);
    for (const node of nodeMap.values()) {
      if (!isUnloaded(node)) continue;
      // The user cleared this parent's subtree, so only another parent can
      // still hold a saved check.
      if (uncheckedUnloadedIds.has(node.id) && !checked.has(node.id)) continue;
      return unknown;
    }
    return [];
  }

  /**
   * Lazy parents the user unchecked before their children loaded, directly
   * or through an ancestor, with `checkMode="deep"`. That uncheck covers the
   * whole subtree, so saved checks under them are dropped once the children
   * load, or at once when no other unloaded parent could hold them.
   * @type {Set<Node["id"]>}
   */
  const uncheckedUnloadedIds = new Set();

  /** @type {(node: TreeNode<any>) => boolean} */
  function isUnloaded(node) {
    const loaded = Array.isArray(node.nodes) && node.nodes.length > 0;
    return node.hasChildren === true && !loaded;
  }

  /**
   * Records the unloaded lazy parents in `nodes` and their subtrees as
   * unchecked, and adds every id visited to `visited`.
   * @param {ReadonlyArray<TreeNode<any>>} nodes
   * @param {Set<Node["id"]>} [visited]
   */
  function markUncheckedUnloaded(nodes, visited) {
    for (const node of nodes) {
      visited?.add(node.id);
      if (isUnloaded(node)) uncheckedUnloadedIds.add(node.id);
      if (Array.isArray(node.nodes)) markUncheckedUnloaded(node.nodes, visited);
    }
  }

  /**
   * Drops the checks under each unchecked lazy parent whose children have
   * loaded, unless the parent was checked again before they arrived.
   * @param {ReadonlyArray<Node["id"]>} ids
   * @returns {ReadonlyArray<Node["id"]>}
   */
  function dropUncheckedSubtrees(ids) {
    const checked = new Set(ids);
    /** @type {Set<Node["id"]>} */
    const dropped = new Set();
    for (const id of [...uncheckedUnloadedIds]) {
      const node = cachedNodeMap?.get(id);
      if (node && isUnloaded(node)) continue;
      uncheckedUnloadedIds.delete(id);
      if (node?.nodes && !checked.has(id)) {
        markUncheckedUnloaded(node.nodes, dropped);
      }
    }
    return dropped.size > 0 ? ids.filter((id) => !dropped.has(id)) : ids;
  }

  /**
   * Same sync-mirror pattern as `setSelectedIds` for checkbox state.
   * @type {(next: ReadonlyArray<Node["id"]>) => void}
   */
  function setCheckedIds(next) {
    checkedIds = next;
    checkedIdsSet = new Set(next);
    prevCheckedIds = next.slice();
  }

  /** @type {(next: ReadonlyArray<Node["id"]>) => void} */
  function setIndeterminateIds(next) {
    if (sameArrayItems(next, indeterminateIds)) return;
    indeterminateIds = next;
    indeterminateIdsSet = new Set(next);
    prevIndeterminateIds = next.slice();
  }

  $: hasCheckRules =
    selectionMode === "checkbox" &&
    checkMode !== "node" &&
    checkRules !== undefined;

  /**
   * Copy of the last `checkRules`, which the page may change in place.
   * @type {Readonly<Record<string, boolean>>}
   */
  let prevCheckRules = {};

  /**
   * Rules for nodes that aren't loaded, by the branches that were checked or
   * cleared as a whole since. In one of those they no longer count.
   * @type {Map<string, Set<string>>}
   */
  const unsureRules = new Map();

  /**
   * How much of each node is checked, while rows show it.
   * @type {import("svelte/store").Writable<ReadonlyMap<Node["id"], import("../utils/tree-check-rules.js").CheckTally> | null>}
   */
  const checkTallies = writable(null);

  /**
   * Checks or clears a node with everything in it.
   * @param {Node} node
   * @param {boolean} checked
   */
  function setRule(node, checked) {
    const tree = stableNodes;
    checkRules = settleUnloadedRules(
      tree,
      setCheckRule(tree, checkRules ?? {}, node.id, checked),
      node.id,
      unsureRules,
      views,
    );
    prevCheckRules = { ...checkRules };
    applyCheckRules(tree);
  }

  /** @param {ReadonlyArray<Node>} tree */
  function applyCheckRules(tree) {
    const rules = checkRules ?? {};
    const { byId, sum } = tallyChecks(
      tree,
      (node, inherited) => ruleFor(rules, node.id, inherited),
      views,
    );
    /** @type {Array<Node["id"]>} */
    const checked = [];
    /** @type {Array<Node["id"]>} */
    const partly = [];
    for (const [id, { state }] of byId) {
      if (state === true) checked.push(id);
      else if (state === "mixed") partly.push(id);
    }
    if (!sameItemSet(checked, new Set(checkedIds))) setCheckedIds(checked);
    setIndeterminateIds(partly);
    setTallies(byId, sum);
  }

  /**
   * Follows a change of the rules by the page, or of the nodes.
   * @param {ReadonlyArray<Node>} tree
   * @param {typeof checkRules} rules
   * @param {boolean} recount
   */
  function syncCheckRules(tree, rules, recount) {
    const changed = !deepEqual({ ...rules }, prevCheckRules);
    if (changed) unsureRules.clear();
    if (unsureRules.size > 0) {
      const kept = dropUnsureRules(tree, rules ?? {}, unsureRules);
      if (kept !== rules) checkRules = kept;
    }
    prevCheckRules = { ...checkRules };
    if (
      recount ||
      changed ||
      prevCheckboxCheckedIds === null ||
      !sameArrayItems(checkedIds, prevCheckboxCheckedIds)
    ) {
      applyCheckRules(tree);
    }
  }

  /** @param {ReadonlyArray<Node>} tree */
  function countCheckedIds(tree) {
    const { byId, sum } = tallyChecks(
      tree,
      (node) => checkedIdsSet.has(node.id),
      views,
    );
    setTallies(byId, sum);
  }

  /**
   * @param {ReadonlyMap<Node["id"], import("../utils/tree-check-rules.js").CheckTally>} byId
   * @param {TreeViewCheckedCount} sum
   */
  function setTallies(byId, sum) {
    checkTallies.set(showCheckedCount ? byId : null);
    if (!deepEqual(sum, checkedCount)) checkedCount = sum;
  }

  /**
   * The `activeId` a user gesture (`clickNode`) last set. Rows auto-select a
   * node when it becomes active, for a programmatic `activeId`. A gesture has
   * already decided the selection (a Ctrl+click may have just removed the
   * row), so `selectNode` skips it.
   * @type {Node["id"] | undefined}
   */
  let gestureActiveId;

  /**
   * Ctrl/Cmd+click semantics: toggle `node`'s multiselect unit and make it
   * the range anchor.
   * @type {(node: Node) => void}
   */
  function toggleSelectionUnit(node) {
    const mode =
      isMultiselect && multiselectMode !== "node" ? multiselectMode : "node";
    const expansionSet = new Set(multiselectExpansionIds(node, mode));
    const currentSet = new Set(selectedIds);
    if (currentSet.has(node.id)) {
      for (const id of expansionSet) currentSet.delete(id);
    } else {
      for (const id of expansionSet) currentSet.add(id);
    }
    setSelectedIds(Array.from(currentSet));
    anchorId = node.id;
  }

  /**
   * Shift+Up/Down in multiselect: toggle the row focus moved to, same as
   * pressing Ctrl+Space on it.
   * @type {(node: Node) => void}
   */
  function shiftArrowToggle(node) {
    activeId = node.id;
    gestureActiveId = node.id;
    toggleSelectionUnit(node);
    dispatch("select", withLiveState(node));
  }

  /** @param {KeyboardEvent} event */
  function isShiftArrowSelect(event) {
    return (
      isMultiselect &&
      event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    );
  }

  /** @type {(node: Node, event?: Event) => void} */
  function clickNode(node, event) {
    keepOpenTo(node.id);
    activeId = node.id;
    gestureActiveId = node.id;

    // Link nodes have no checkbox; they fire `select` like highlight mode.
    if (selectionMode === "checkbox") {
      if (node.href !== undefined) {
        dispatch("select", withLiveState(node));
        return;
      }

      // The checkbox label synthesizes a second click on the hidden input
      // with `detail: 0`. Real pointer clicks have `detail >= 1`, so skip
      // the forwarded one to avoid toggling twice.
      const isForwardedLabelClick =
        event?.target instanceof HTMLInputElement &&
        /** @type {MouseEvent} */ (event).detail === 0;

      if (isForwardedLabelClick) return;

      // Enter/Space always toggles. Pointer clicks only toggle when they
      // hit the checkbox, not the rest of the row.
      const isKeyboardActivation = event?.type === "keydown";
      const clickedCheckbox =
        isKeyboardActivation ||
        /** @type {Element | undefined} */ (event?.target)?.closest?.(
          ".bx--checkbox-wrapper",
        ) != null;

      if (!clickedCheckbox) return;

      const checked = !checkedIdsSet.has(node.id);
      if (hasCheckRules) {
        setRule(node, checked);
      } else {
        if (!checked && checkMode !== "node") {
          markUncheckedUnloaded([cachedNodeMap?.get(node.id) ?? node]);
        }
        setCheckedIds(
          toggleCheckboxNode(treeNodes, checkedIds, node.id, checked, {
            cascade: checkMode !== "node",
          }),
        );
      }
      dispatch("check", withLiveState(node));
      return;
    }

    const mode =
      isMultiselect && multiselectMode !== "node" ? multiselectMode : "node";

    if (isMultiselect && event) {
      const isMeta =
        /** @type {MouseEvent | KeyboardEvent} */ (event).metaKey ||
        /** @type {MouseEvent | KeyboardEvent} */ (event).ctrlKey;
      const isShift = /** @type {MouseEvent | KeyboardEvent} */ (event)
        .shiftKey;

      if (isMeta && !isShift) {
        toggleSelectionUnit(node);
      } else if (isShift && anchorId != null) {
        const visibleIds = traverseVisible(shownNodes, expandedIdsSet)
          .filter((n) => !n.disabled)
          .map((n) => n.id);
        const anchorIndex = visibleIds.indexOf(anchorId);
        const currentIndex = visibleIds.indexOf(node.id);
        const sliceIds =
          currentIndex === -1
            ? null
            : rangeSlice(visibleIds, anchorIndex, currentIndex);
        if (sliceIds === null) {
          setSelectedIds(multiselectExpansionIds(node, mode));
          anchorId = node.id;
        } else {
          if (mode === "node") {
            setSelectedIds(sliceIds);
          } else {
            const ordered = [];
            const seen = new Set();
            for (const id of sliceIds) {
              const n = cachedNodeMap?.get(id);
              if (!n) continue;
              for (const eid of multiselectExpansionIds(n, mode)) {
                if (!seen.has(eid)) {
                  seen.add(eid);
                  ordered.push(eid);
                }
              }
            }
            setSelectedIds(ordered);
          }
        }
      } else {
        setSelectedIds(multiselectExpansionIds(node, mode));
        anchorId = node.id;
      }
    } else {
      setSelectedIds([node.id]);
    }

    dispatch("select", withLiveState(node));
  }

  /** @type {(node: Node) => void} */
  function selectNode(node) {
    // Focus movement must not check the node in checkbox mode.
    if (selectionMode === "checkbox") return;
    if (node.id === gestureActiveId) return;

    if (isMultiselect) {
      const mode = multiselectMode === "node" ? "node" : multiselectMode;
      const expansion = multiselectExpansionIds(node, mode);
      const set = new Set(selectedIds);
      for (const id of expansion) set.add(id);
      setSelectedIds(Array.from(set));
    } else {
      setSelectedIds([node.id]);
    }
  }

  /** @type {(node: Node, expanded: boolean) => void} */
  function expandNode(node, expanded) {
    if (expanded) {
      let removedSibling = false;
      if (autoCollapse) {
        const siblingIds = getCachedSiblingIds(node.id);
        for (const siblingId of siblingIds) {
          if (expandedIdsSet.delete(siblingId)) removedSibling = true;
        }
      }
      const added = !expandedIdsSet.has(node.id);
      if (added) expandedIdsSet.add(node.id);
      if (!added && !removedSibling) return;
      // Bulk sibling collapse needs a full copy; single-id toggles append.
      expandedIds = removedSibling
        ? Array.from(expandedIdsSet)
        : [...expandedIds, node.id];
    } else {
      if (!expandedIdsSet.has(node.id)) return;
      searchOpenedIds.delete(node.id);
      expandedIdsSet.delete(node.id);
      expandedIds = expandedIds.filter((id) => id !== node.id);
    }
    prevExpandedIds = expandedIds.slice();
  }

  /** @type {import("svelte/store").Writable<import("../utils/tree-search.js").TreeSearch | null>} */
  const search = writable(null);
  /** @type {import("svelte/store").Writable<Node["id"] | null>} */
  const shownMatchId = writable(null);
  const sharedMatchesInsideText = writable(matchesInsideText);
  $: sharedMatchesInsideText.set(matchesInsideText);

  let prevSearchText = "";
  /** @type {ReadonlyArray<Node> | null} */
  let prevSearchNodes = null;
  /**
   * The branches open only for the current match.
   * @type {Set<Node["id"]>}
   */
  const searchOpenedIds = new Set();
  /**
   * What the reader saw before the search.
   * @type {{ activeId: Node["id"]; levelId: Node["id"] | null | undefined; scroller: Element | null; top: number }}
   */
  let beforeSearch = { activeId, levelId, scroller: null, top: 0 };

  /**
   * @param {string} text
   * @param {ReadonlyArray<Node>} nodes
   * @param {Node["id"] | null} matchId
   */
  function updateSearch(text, nodes, matchId) {
    if (text === "") {
      if ($search) endSearch();
      return;
    }
    const typed = text !== prevSearchText;
    if (typed || nodes !== prevSearchNodes) {
      const isFirst = $search === null;
      if (isFirst) beforeSearch = currentView();
      prevSearchText = text;
      prevSearchNodes = nodes;
      const found = searchTree(nodes, text, activeId);
      search.set(found);
      matchIds = found.ids;
      const keep = matchId !== null && found.ranges.has(matchId);
      if (!keep || (typed && !isFirst)) {
        currentMatchId = found.firstId;
      }
    }
    if (currentMatchId !== $shownMatchId) showMatch(currentMatchId);
  }

  function currentView() {
    const root = levels ? levelsRef : virtualize ? scrollContainerRef : ref;
    const scroller = virtualize
      ? root
      : root && getScrollableAncestors(root)[0];
    return scroller instanceof Element
      ? { activeId, levelId, scroller, top: scroller.scrollTop }
      : { activeId, levelId, scroller: null, top: 0 };
  }

  /** Leaves the tree as it was before the search. */
  function endSearch() {
    const {
      activeId: prevActiveId,
      levelId: prevLevelId,
      scroller,
      top,
    } = beforeSearch;
    const hadFocus = focusedRowId() !== undefined;
    prevSearchText = "";
    prevSearchNodes = null;
    search.set(null);
    shownMatchId.set(null);
    matchIds = [];
    currentMatchId = null;
    openOnlyTo(null);
    searchOpenedIds.clear();
    if (levels && activeId === prevActiveId) levelId = prevLevelId;
    if (hadFocus) return;
    tick().then(() => {
      if (activeId !== prevActiveId) scrollToRow(activeId);
      else if (scroller && scroller === scrollContainerRef) {
        virtualSetScrollTop(top);
      } else if (scroller) scroller.scrollTop = top;
    });
  }

  /**
   * @param {Node["id"] | null} id
   * @param {boolean} [movesFocus]
   */
  function showMatch(id, movesFocus = false) {
    shownMatchId.set(id);
    openOnlyTo(id, movesFocus);
    if (levels && id !== null) levelId = parentLevelOf(id);
    if (id !== null) scrollToRow(id);
  }

  /** @param {1 | -1} step */
  function stepMatch(step, movesFocus = false) {
    const count = matchIds.length;
    if (count === 0) return;
    const index =
      currentMatchId === null ? -1 : matchIds.indexOf(currentMatchId);
    const from = index === -1 && step === -1 ? 0 : index;
    const id = matchIds[(from + step + count) % count];
    currentMatchId = id;
    showMatch(id, movesFocus);
  }

  /**
   * F3 and Cmd or Ctrl+G go to the next match, as in a browser.
   * @param {KeyboardEvent} event
   * @returns {boolean} Whether it was one of them
   */
  function handleSearchKey(event) {
    if (!$search) return false;
    const isFindNext =
      event.key === "F3" ||
      (event.key.toLowerCase() === "g" && (event.metaKey || event.ctrlKey));
    if (!isFindNext) return false;
    event.preventDefault();
    stepMatch(event.shiftKey ? -1 : 1, true);
    if (currentMatchId !== null) {
      showNode(currentMatchId, { expand: false, select: false });
    }
    return true;
  }

  /** @returns {Node["id"] | undefined} */
  function focusedRowId() {
    if (typeof document === "undefined") return undefined;
    const root = virtualConfig ? scrollContainerRef : ref;
    const active = document.activeElement;
    if (!root?.contains(active)) return undefined;
    const row = getTreeItemFromTarget(active);
    return row ? nodeIdFromTreeItem(row) : undefined;
  }

  /**
   * Opens the branches this node is in, and closes the ones the search
   * opened before.
   * @param {Node["id"] | null} id
   * @param {boolean} [movesFocus]
   */
  function openOnlyTo(id, movesFocus = false) {
    const way = id === null ? [] : shownAncestorIds(id);
    const keep = new Set(way);
    const focusedId = focusedRowId();
    // A branch with the focus in it stays, unless the focus moves too.
    if (
      focusedId !== undefined &&
      (!movesFocus || (id !== null && getNode(id)?.disabled))
    ) {
      for (const parentId of getAncestorIds(focusedId, cachedParentIdById)) {
        keep.add(parentId);
      }
    }
    const next = new Set(expandedIds);
    let changed = false;
    for (const openedId of searchOpenedIds) {
      if (keep.has(openedId)) continue;
      searchOpenedIds.delete(openedId);
      if (next.delete(openedId)) changed = true;
    }
    for (const parentId of way) {
      if (next.has(parentId)) continue;
      next.add(parentId);
      searchOpenedIds.add(parentId);
      changed = true;
    }
    if (!changed) return;
    expandedIdsSet = next;
    expandedIds = Array.from(next);
    prevExpandedIds = expandedIds.slice();
  }

  /**
   * The branches a picked node is in stay open after the search.
   * @param {Node["id"]} id
   */
  function keepOpenTo(id) {
    for (const parentId of getAncestorIds(id, cachedParentIdById)) {
      searchOpenedIds.delete(parentId);
    }
  }

  /** @param {Node["id"]} id */
  async function scrollToRow(id) {
    await tick();
    if (levels) {
      levelsView?.scrollToRow(id);
      return;
    }
    if (virtualConfig) {
      scrollVirtualRowIntoView(id);
      return;
    }
    const depth = getAncestorIds(id, cachedParentIdById).length;
    const selector = treeRowIdSelector(id);
    let row = ref?.querySelector(selector);
    for (let i = 0; !row && i < depth * 2; i++) {
      // eslint-disable-next-line no-await-in-loop -- each tick waits for the next reveal flush
      await tick();
      row = ref?.querySelector(selector);
    }
    row
      ?.querySelector(".bx--tree-node__label")
      ?.scrollIntoView?.({ block: "nearest" });
  }

  /**
   * @param {import("../utils/tree-search.js").TreeSearch | null} found
   * @param {Node["id"] | null} matchId
   * @param {{ id: any; expanded?: boolean }} node
   * @returns {TreeViewMatch | null}
   */
  function matchOf(found, matchId, node) {
    if (!found) return null;
    return {
      range: found.ranges.get(node.id) ?? null,
      inside: node.expanded ? 0 : (found.inside.get(node.id) ?? 0),
      current: node.id === matchId,
    };
  }

  /** @type {(node: Node) => void} */
  function focusNode(node) {
    lastFocusedId = node.id;
    if (virtualConfig) virtualFocusedId = node.id;
    if (hasMenu) {
      menuNodeId = node.id;
      const row = document.activeElement;
      if (!virtualConfig && row instanceof HTMLElement) {
        resetNodeTabIndices();
        setRovingTabStop(row);
      }
    }
    dispatch("focus", withLiveState(node));
  }

  /** @type {(node: Node) => void} */
  function toggleNode(node) {
    dispatch("toggle", withLiveState(node));
  }

  /** @type {Node["id"] | null} */
  let editingId = null;
  /** Text the node carried when the current edit session started. */
  let editingText = "";

  /** @type {(node: Node | null) => node is Node} */
  function isNodeEditable(node) {
    if (!editable || node == null || "branchRow" in node) return false;
    if (node.disabled || node.href) return false;
    return node.editable !== false;
  }

  /** @type {import("svelte/store").Writable<string | null>} */
  const editError = writable(null);
  const editBusy = writable(false);

  /** Stands for a node in `addNode`, until the app adds it. */
  const DRAFT_ID = "ccs-new-node";

  /**
   * The new node, and the one `addNode` was called with.
   * @type {{ parentId: Node["id"] | null; node: Node; from: Node["id"] | null } | null}
   */
  let draft = null;

  /**
   * What had the focus before the name field, after a menu gave it back.
   * @type {Element | null}
   */
  let editOpener = null;

  /**
   * Names and deletions that wait for `waitUntil`.
   * @type {ReadonlyMap<Node["id"], string>}
   */
  let pendingTexts = new Map();
  /** @type {ReadonlySet<Node["id"]>} */
  let pendingDeletes = new Set();

  /** @type {(node: Node) => void} */
  function startEdit(node) {
    if (!isNodeEditable(node)) return;
    draft = null;
    openEdit(node.id, String(node.text ?? ""));
    renameLabel.set(labelText ? `Rename ${labelText}` : "Rename");
  }

  /**
   * @param {Node["id"]} id
   * @param {string} text
   */
  function openEdit(id, text) {
    editingId = id;
    editingText = text;
    editError.set(null);
    editBusy.set(false);
    editingNodeId.set(id);
  }

  function closeEdit() {
    editingId = null;
    draft = null;
    editError.set(null);
    editBusy.set(false);
    editingNodeId.set(null);
  }

  /** Whether the focus is in the tree, or went away with a row. */
  function holdsFocus() {
    const root = virtualConfig ? scrollContainerRef : ref;
    const active = document.activeElement;
    return (
      active === null || active === document.body || !!root?.contains(active)
    );
  }

  /**
   * Dispatches an event with a `waitUntil` that takes a promise.
   * @param {"rename" | "add" | "delete" | "move"} type
   * @param {Record<string, unknown>} detail
   * @returns {Promise<boolean> | null} Resolves to whether it was saved
   */
  function sendEdit(type, detail) {
    /** @type {Promise<boolean> | null} */
    let saved = null;
    dispatch(type, {
      ...detail,
      /** @param {Promise<unknown>} promise */
      waitUntil(promise) {
        saved = Promise.resolve(promise).then(
          () => true,
          () => false,
        );
      },
    });
    return saved;
  }

  /** @param {Node["id"] | null} id */
  function childrenOf(id) {
    return id === null
      ? (cachedNodes ?? treeNodes)
      : /** @type {ReadonlyArray<any>} */ (getNode(id)?.nodes ?? []);
  }

  /** @param {Node["id"]} id */
  function parentIdOf(id) {
    const parentId = cachedParentIdById?.get(id);
    return parentId === undefined || parentId === ROOT_PARENT_ID
      ? null
      : /** @type {Node["id"]} */ (parentId);
  }

  /**
   * Why the name in the field can't be used. An empty or unchanged one
   * cancels instead.
   * @param {string} name
   */
  function findNameError(name) {
    if (editingId === null || name === "" || name === editingText) return null;
    const id = editingId;
    const parentId = draft ? draft.parentId : parentIdOf(id);
    return (
      validateName?.(name, {
        node: draft ? null : getNode(id),
        parent: parentId === null ? null : getNode(parentId),
        siblings: childrenOf(parentId).filter((node) => node.id !== id),
      }) || null
    );
  }

  /**
   * @param {string} value
   * @param {boolean} [refocus] `false` when the reader left the field
   */
  async function commitEdit(value, refocus = true) {
    if (editingId === null || $editBusy) return;
    const id = editingId;
    const text = value.trim();
    const error = findNameError(text);
    if (error && refocus) {
      editError.set(error);
      return;
    }
    if (error || text === "" || text === editingText) {
      cancelEdit(refocus);
      return;
    }
    if (draft) {
      commitDraft(draft, text, refocus);
      return;
    }
    const previousText = editingText;
    closeEdit();
    const saved = sendEdit("rename", { id, text, previousText });
    if (saved) pendingTexts = new Map(pendingTexts).set(id, text);
    await tick();
    if (refocus) focusRow(id);
    if (!saved) return;

    await saved;
    const hadFocus = holdsFocus() && focusedRowId() === id;
    if (pendingTexts.get(id) === text) {
      const rest = new Map(pendingTexts);
      rest.delete(id);
      pendingTexts = rest;
    }
    await tick();
    // The row may have moved to the place of its new name.
    if (hadFocus && focusedRowId() !== id) focusRow(id);
  }

  /**
   * @param {NonNullable<typeof draft>} added
   * @param {string} text
   * @param {boolean} refocus
   */
  async function commitDraft(added, text, refocus) {
    const { parentId, from } = added;
    const { id: _id, ...fields } = added.node;
    const before = new Set(childrenOf(parentId).map((node) => node.id));
    const saved = sendEdit("add", { parentId, node: { ...fields, text } });
    let moveFocus = refocus;
    if (saved) {
      editBusy.set(true);
      await saved;
      if (draft !== added) return;
      moveFocus = holdsFocus();
    }
    closeEdit();
    await tick();
    const made = childrenOf(parentId).filter((node) => !before.has(node.id));
    const node = made.find((item) => item.text === text) ?? made[0];
    if (node) {
      keepShown(node.id);
      await tick();
    }
    if (!moveFocus) return;
    if (node) focusRow(node.id);
    else restoreFocus(from);
  }

  /** @param {Node["id"] | null} id */
  function restoreFocus(id) {
    if (id !== null) focusRow(id);
    else if (editOpener instanceof HTMLElement) editOpener.focus();
  }

  async function cancelEdit(refocus = true) {
    if (editingId === null || $editBusy) return;
    const from = draft ? draft.from : editingId;
    closeEdit();
    await tick();
    if (refocus) restoreFocus(from);
  }

  /** @type {import("./TreeViewMove.svelte").default | null} */
  let moveView = null;
  $: if (movable) lazyTreeViewMove.load();

  /** @type {import("../utils/tree-move.js").TreeMoveModel} */
  const moveModel = {
    getNode: (id) => getNode(id),
    childrenOf,
    parentIdOf,
    idOf: nodeIdFromTreeItem,
    isOpen: (id) => expandedIdsSet.has(id),
    setOpen(id, open) {
      const node = getNode(id);
      if (!node || !isExpandableNode(node)) return;
      expandNode(node, open);
      toggleNode(node);
    },
    send: (detail) => sendEdit("move", detail),
    refuse: (detail) => dispatch("move:refused", detail),
    holdsFocus,
    show(id, focus) {
      const parentId = parentIdOf(id);
      // Not `id` itself, which stays open or closed.
      if (parentId !== null) {
        showNode(parentId, { select: false, focus: false });
        const parent = getNode(parentId);
        if (parent) expandNode(parent, true);
      }
      keepShown(id);
      if (levels) levelId = parentLevelOf(id);
      if (focus) tick().then(() => focusRow(id));
    },
  };

  /**
   * @param {KeyboardEvent} event
   * @param {Node | null | undefined} node
   * @returns {boolean} Whether the key moved a node, or cut it
   */
  function handleMoveKey(event, node) {
    if (!moveView || !node || "branchRow" in node) return false;
    return moveView.handleKey(event, node.id);
  }

  /** @param {Element | null} opener */
  function handleEditOpen(opener) {
    editOpener = opener;
  }

  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  function handleEditInput(event) {
    editError.set(findNameError(event.currentTarget.value.trim()));
  }

  /** @param {KeyboardEvent & { currentTarget: HTMLInputElement }} event */
  function handleEditKeyDown(event) {
    if (isImeComposition(event)) return;
    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      commitEdit(event.currentTarget.value);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  }

  /** @param {FocusEvent & { currentTarget: HTMLInputElement }} event */
  function handleEditBlur(event) {
    // The window lost the focus, not the field.
    if (document.activeElement === event.currentTarget) return;
    commitEdit(event.currentTarget.value, false);
  }

  let initialRenderComplete = false;

  /**
   * In server markup, the row that gets the tab stop once the tree mounts
   * (the selected one, else the first enabled one), so the tree is reachable
   * by keyboard before scripts run. In the browser the roving tab stop below
   * takes over.
   * @type {string | number | undefined}
   */
  const serverTabStopId =
    typeof window === "undefined" ? resolveServerTabStopId() : undefined;

  function resolveServerTabStopId() {
    if (rootId !== null) return rootId;
    const rows = traverseVisible(nodes, new Set(expandedIds)).filter(
      (node) => !node.disabled,
    );
    const selected = new Set(selectionMode === "checkbox" ? [] : selectedIds);
    return (
      rows.find((node) => node.id === activeId) ??
      rows.find((node) => selected.has(node.id)) ??
      rows[0]
    )?.id;
  }

  // In RTL, child rows indent toward the left, so Left expands and Right
  // collapses. A LayoutDirection gives the direction. Without one, read
  // the computed direction on each arrow key, since nothing reports a
  // `dir` change on an ancestor.
  const layoutDirection = getLayoutDirection();

  /**
   * The key pressed, with ArrowLeft and ArrowRight swapped in RTL, so
   * "ArrowRight" always means toward the children.
   * @param {KeyboardEvent} event
   * @returns {string}
   */
  function treeKey(event) {
    const node =
      event.currentTarget instanceof Element ? event.currentTarget : null;
    return inlineKey(event.key, $layoutDirection, node);
  }

  createIdScope(id);

  /**
   * Whether the consumer filled `badgeChildren`. TreeView forwards the slot
   * to every node, so a node can't tell from its own `$$slots`.
   * @type {boolean}
   */
  const badgeSlot = Boolean($$slots.badgeChildren);

  /**
   * Whether the consumer filled `menu`, so the rows have a button.
   * @type {boolean}
   */
  const hasMenu = Boolean($$slots.menu);

  /** @type {TreeViewMenu | null} */
  let rowMenu = null;

  /**
   * The node the menu is for: the one it's open on, or the row with focus,
   * whose shortcuts work.
   * @type {Node["id"] | null}
   */
  let menuNodeId = null;

  /** @type {import("svelte/store").Writable<Node["id"] | null>} */
  const openMenuId = writable(null);
  const sharedMenuText = writable(menuText);
  $: sharedMenuText.set(menuText);

  /**
   * @param {Node["id"]} id
   * @param {Element} opener
   * @param {MouseEvent} [event] The right-click
   */
  async function openRowMenu(id, opener, event) {
    if (event === undefined && $openMenuId === id) return;
    menuNodeId = id;
    openMenuId.set(id);
    // Its options are the new node's, and with them its size.
    await tick();
    if (event) {
      rowMenu?.show({ x: event.clientX, y: event.clientY, pointer: true });
      return;
    }
    const { left, right, bottom } = opener.getBoundingClientRect();
    const rtl = resolveLayoutDirection($layoutDirection, opener) === "rtl";
    rowMenu?.show({ x: rtl ? right : left, y: bottom });
  }

  /** @param {MouseEvent} event */
  function handleContextMenu(event) {
    if (!hasMenu || !(event.target instanceof Element)) return;
    if (event.target.closest("input")) return;
    const label = event.target.closest(".bx--tree-node__label");
    const row = getTreeItemFromTarget(label);
    const id = row ? nodeIdFromTreeItem(row) : undefined;
    if (!(row instanceof HTMLElement) || id === undefined) return;
    if (getNode(id)?.disabled) return;
    event.preventDefault();
    // Not selected: the menu gives the focus back to the row.
    focusQuietly(row, { preventScroll: true });
    openRowMenu(id, row, event);
  }

  /**
   * Opens the menu, or runs the option with this shortcut.
   * @param {KeyboardEvent} event
   * @param {Element | null} row
   * @param {Node | null | undefined} node
   * @returns {boolean} Whether the menu took the key
   */
  function handleMenuKey(event, row, node) {
    if (!hasMenu || !row || !node || node.disabled || "branchRow" in node) {
      return false;
    }
    if (
      event.key === "ContextMenu" ||
      (event.key === "F10" && event.shiftKey)
    ) {
      event.preventDefault();
      openRowMenu(node.id, row.querySelector(".bx--tree-node__label") ?? row);
      return true;
    }
    if (menuNodeId !== node.id || !rowMenu?.runShortcut(event)) return false;
    event.preventDefault();
    return true;
  }

  /**
   * The statuses inside each branch.
   * @type {import("svelte/store").Writable<Map<Node["id"], Record<string, number>>>}
   */
  const statusCounts = writable(new Map());
  /**
   * @type {import("svelte/store").Writable<{
   *   statusText: (status: TreeNodeStatus, count?: number) => string;
   *   statusInsideText: (statuses: string) => string;
   * }>}
   */
  const statusTexts = writable({ statusText, statusInsideText });
  $: statusTexts.set({ statusText, statusInsideText });

  /**
   * The row that had focus last.
   * @type {Node["id"] | undefined}
   */
  let lastFocusedId;

  /**
   * @param {1 | -1} step
   * @param {Node["id"] | undefined} [from]
   * @returns {boolean} Whether there is a problem to go to
   */
  function goToProblem(step, from = lastFocusedId ?? activeId) {
    // A branch on its own keeps to the nodes in it.
    const { nodeMap, parentIdById } = buildTreeMaps(rootNodes);
    const closed = !expandedIdsSet.has(from);
    const [shown] = closed ? risingStatuses($statusCounts.get(from)) : [];
    const id = findProblem({
      nodeMap,
      parentIdById,
      from,
      step,
      inside: shown?.[0],
    });
    if (id === undefined) return false;
    showNode(id, { select: false });
    return true;
  }

  setContext("carbon:TreeView", {
    hasMenu,
    openMenuId,
    menuText: sharedMenuText,
    openRowMenu,
    badgeSlot,
    branchViews,
    branchText,
    checkTallies,
    activateBranchRow,
    focusBranchRow,
    statusCounts,
    statusTexts,
    goToProblem,
    treeId,
    serverTabStopId,
    activeNodeId,
    selectedNodeIds,
    expandedNodeIds,
    selectedIdSet,
    checkedIdSet,
    expandedIdSet,
    indeterminateIdSet,
    multiselect: sharedMultiselect,
    selectionMode: sharedSelectionMode,
    editable: sharedEditable,
    editingNodeId,
    renameLabel,
    isNodeEditable,
    startEdit,
    editError,
    editBusy,
    handleEditOpen,
    handleEditInput,
    handleEditKeyDown,
    handleEditBlur,
    clickNode,
    selectNode,
    expandNode,
    focusNode,
    toggleNode,
    search,
    shownMatchId,
    matchesInsideText: sharedMatchesInsideText,
    treeKey,
    /** @type {() => boolean} */
    isInitialRender: () => !initialRenderComplete,
  });

  /**
   * Elements this component set to `tabindex="0"`. Every row renders
   * `tabindex="-1"`, so these are the only tab stops in the tree and the
   * roving reset can clear them directly instead of querying the whole tree
   * on every arrow key.
   * @type {Set<HTMLElement>}
   */
  const rovingTabStops = new Set();

  /**
   * The row with the tab stop is neither selected nor one the reader went to,
   * so a selected row that comes into view takes it.
   */
  let isTabStopDefault = false;

  function resetNodeTabIndices() {
    isTabStopDefault = false;
    for (const element of rovingTabStops) {
      if (element.isConnected) element.tabIndex = -1;
    }
    rovingTabStops.clear();
  }

  /** @param {HTMLElement} node */
  function setRovingTabStop(node) {
    node.tabIndex = 0;
    rovingTabStops.add(node);
    if (!hasMenu) return;
    // Tab goes from the row to its button.
    /** @type {HTMLElement | null} */
    const button = node.querySelector(
      ":scope > .bx--tree-node__label > .bx--tree-node__menu",
    );
    if (!button) return;
    button.tabIndex = 0;
    rovingTabStops.add(button);
  }

  /** @param {EventTarget | null} target */
  function getTreeItemFromTarget(target) {
    if (!(target instanceof Element)) return null;
    if (target.classList.contains("bx--tree-node")) return target;
    return target.closest(".bx--tree-node");
  }

  /** Type-ahead search buffer, reset after `TYPEAHEAD_RESET_MS` of inactivity. */
  let typeAheadBuffer = "";
  const resetTypeAheadBuffer = createDelayedSetter();

  /**
   * Append the typed key to the buffer (re-arming the reset timer) and return
   * the query to match: a repeated single character (e.g. "bbb") collapses to
   * that character so repeated presses cycle through matches.
   *
   * @param {KeyboardEvent} event
   * @returns {string}
   */
  function pushTypeAheadChar(event) {
    typeAheadBuffer += event.key.toLowerCase();
    resetTypeAheadBuffer(TYPEAHEAD_RESET_MS, () => {
      typeAheadBuffer = "";
    });

    const isRepeatedChar =
      typeAheadBuffer.length > 1 &&
      [...typeAheadBuffer].every((c) => c === typeAheadBuffer[0]);
    return isRepeatedChar ? typeAheadBuffer[0] : typeAheadBuffer;
  }

  /** @returns {Element[]} Visible (non-disabled, non-hidden) tree items in document order. */
  function collectVisibleTreeItems() {
    if (!treeWalker || !ref) return [];
    treeWalker.currentNode = ref;
    /** @type {Element[]} */
    const items = [];
    let n = treeWalker.nextNode();
    while (n) {
      items.push(/** @type {Element} */ (n));
      n = treeWalker.nextNode();
    }
    return items;
  }

  /**
   * Moves focus to the next visible node whose label starts with the
   * typed search string, cycling from the current item. Repeating the
   * same character (e.g. "bbb") cycles through matches for that letter,
   * matching native `<select>`-style type-ahead.
   * @param {KeyboardEvent} event
   * @param {Element} treeItem
   * @returns {boolean} Whether the event was handled as type-ahead input.
   */
  function handleTypeAhead(event, treeItem) {
    if (!isTypeaheadKey(event)) return false;

    const query = pushTypeAheadChar(event);

    const items = collectVisibleTreeItems().filter(
      (item) => !item.classList.contains("bx--tree-node--branch-row"),
    );
    if (items.length === 0) return true;

    const startIndex = Math.max(items.indexOf(treeItem), 0);

    for (let offset = 1; offset <= items.length; offset++) {
      const candidate = items[(startIndex + offset) % items.length];
      const label = (candidate.textContent ?? "").trim().toLowerCase();
      if (label.startsWith(query)) {
        resetNodeTabIndices();
        if (candidate instanceof HTMLElement) {
          setRovingTabStop(candidate);
          candidate.focus();
        }
        break;
      }
    }

    return true;
  }

  /**
   * Keeps the keys of the tree from what is around it. A dialog closes on
   * Escape, and keeps Tab inside.
   * @param {KeyboardEvent} event
   */
  function stopTreeKey(event) {
    if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation();
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    stopTreeKey(event);

    if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "ArrowLeft" ||
      event.key === "ArrowRight" ||
      event.key === "Home" ||
      event.key === "End"
    ) {
      event.preventDefault();
    }

    if (!treeWalker || !ref) return;

    const treeItem = getTreeItemFromTarget(event.target);
    if (!treeItem) return;

    if (hasMenu || moveView) {
      const rowId = nodeIdFromTreeItem(treeItem);
      const rowNode = rowId === undefined ? null : getNode(rowId);
      if (handleMenuKey(event, treeItem, rowNode)) return;
      if (handleMoveKey(event, rowNode)) return;
    }

    if (handleSearchKey(event)) return;

    if (event.key === "F2") {
      const rowId = nodeIdFromTreeItem(treeItem);
      const rowNode = rowId === undefined ? null : getNode(rowId);
      if (isNodeEditable(rowNode)) {
        event.preventDefault();
        startEdit(rowNode);
      }
      return;
    }

    if (event.key === "F8") {
      const from = nodeIdFromTreeItem(treeItem);
      if (goToProblem(event.shiftKey ? -1 : 1, from)) event.preventDefault();
      return;
    }

    if (handleTypeAhead(event, treeItem)) return;

    treeWalker.currentNode = treeItem;

    /** @type {globalThis.Node | null} */
    let nextFocusNode = null;

    if (event.key === "ArrowUp") {
      nextFocusNode = treeWalker.previousNode();
    }
    if (event.key === "ArrowDown") {
      nextFocusNode = treeWalker.nextNode();
    }

    const isHomeOrEnd = event.key === "Home" || event.key === "End";
    const isSelectAll =
      isMultiselect &&
      (event.code === "KeyA" || event.key === "a" || event.key === "A") &&
      (event.ctrlKey || event.metaKey);

    if (isHomeOrEnd || isSelectAll) {
      /** @type {Array<string | number>} */
      const nodeIds = [];

      if (isHomeOrEnd) {
        if (
          isMultiselect &&
          event.shiftKey &&
          (event.ctrlKey || event.metaKey) &&
          treeItem instanceof HTMLElement
        ) {
          const hid = nodeIdFromTreeItem(treeItem);
          if (hid !== undefined) nodeIds.push(hid);
        }
        while (
          event.key === "Home"
            ? treeWalker.previousNode()
            : treeWalker.nextNode()
        ) {
          nextFocusNode = treeWalker.currentNode;
          if (
            isMultiselect &&
            event.shiftKey &&
            (event.ctrlKey || event.metaKey) &&
            nextFocusNode instanceof Element
          ) {
            const nid = nodeIdFromTreeItem(nextFocusNode);
            if (nid !== undefined) nodeIds.push(nid);
          }
        }
      }

      if (isSelectAll) {
        event.preventDefault();
        ensureFlatIndex();
        const visibleEls = new Map(
          Array.from(
            ref?.querySelectorAll(
              '[role="treeitem"]:not(.bx--tree-node--hidden)',
            ) ?? [],
          ).map((element) => [element.getAttribute(TREE_ROW_ID_ATTR), element]),
        );
        for (const n of /** @type {Node[]} */ (cachedFlattenedNodes)) {
          if (n.disabled) continue;
          const element = visibleEls.get(String(n.id));
          if (!element || isUnderCollapsedSubtree(element)) continue;
          nodeIds.push(n.id);
        }
      }

      setSelectedIds([...new Set(selectedIds.concat(nodeIds))]);
    }

    if (nextFocusNode && nextFocusNode !== treeItem) {
      resetNodeTabIndices();
      if (nextFocusNode instanceof HTMLElement) {
        setRovingTabStop(nextFocusNode);
        nextFocusNode.focus();
      }

      if (isShiftArrowSelect(event) && nextFocusNode instanceof Element) {
        const node = cachedNodeMap?.get(nodeIdFromTreeItem(nextFocusNode));
        if (node && !node.disabled) shiftArrowToggle(node);
      }
    }
  }

  /** @type {ReadonlyArray<Node> | null} */
  let prevNodesForTabStop = null;
  /** @type {null | HTMLElement} */
  let prevRefForTabStop = null;
  /** @type {Node["id"] | undefined} */
  let prevActiveIdForTabStop;
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevSelectedIdsForTabStop = [];
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevExpandedIdsForTabStop = [];

  /**
   * The active row, else the first selected one, unless it's disabled or
   * inside a closed branch.
   * @returns {HTMLElement | undefined}
   */
  function findSelectedRow() {
    /** @param {Element} row */
    const canFocus = (row) =>
      row instanceof HTMLElement &&
      !row.matches(".bx--tree-node--disabled, .bx--tree-node--hidden") &&
      !isUnderCollapsedSubtree(row);

    const activeRow = cachedNodeMap?.has(activeId)
      ? ref?.querySelector(treeRowIdSelector(activeId))
      : null;
    if (activeRow && canFocus(activeRow)) {
      return /** @type {HTMLElement} */ (activeRow);
    }
    // A checkbox tree checks nodes, which isn't the selection.
    if (!ref || isCheckboxMode || selectedIds.length === 0) return undefined;
    return /** @type {HTMLElement | undefined} */ (
      [...ref.querySelectorAll(".bx--tree-node--selected")].find(canFocus)
    );
  }

  /**
   * Puts the tab stop on the row with focus, else on the selected row, else on
   * the first one. A row the reader went to keeps it until the selection
   * changes, so new-but-equal `nodes` query nothing.
   * @param {boolean} selectionChanged
   */
  function syncTabStop(selectionChanged) {
    if (!ref) return;

    const [current] = rovingTabStops;
    const isReachable =
      current?.isConnected === true && !isUnderCollapsedSubtree(current);
    const hasSelection =
      selectedIds.length > 0 || cachedNodeMap?.has(activeId) === true;
    if (
      isReachable &&
      !selectionChanged &&
      !(isTabStopDefault && hasSelection)
    ) {
      return;
    }

    const focused = ref.contains(document.activeElement)
      ? getTreeItemFromTarget(document.activeElement)
      : null;
    const row = focused ?? (hasSelection ? findSelectedRow() : null);
    if (!row && isReachable) {
      isTabStopDefault = true;
      return;
    }

    const nextRow =
      row ??
      ref.querySelector(
        ".bx--tree-node:not(.bx--tree-node--disabled):not(.bx--tree-node--hidden)",
      );
    if (nextRow !== current) {
      resetNodeTabIndices();
      if (nextRow instanceof HTMLElement) setRovingTabStop(nextRow);
    }
    isTabStopDefault = !row;
  }

  afterUpdate(() => {
    const selectionChanged =
      activeId !== prevActiveIdForTabStop ||
      !sameArrayItems(selectedIds, prevSelectedIdsForTabStop);
    prevActiveIdForTabStop = activeId;
    prevSelectedIdsForTabStop = selectedIds;

    // The selection has the tab stop again, unless the reader is in the tree.
    if (
      selectionChanged &&
      virtualConfig &&
      virtualFocusedId !== undefined &&
      !scrollContainerRef?.contains(document.activeElement)
    ) {
      virtualFocusedId = undefined;
    }

    if (!ref) return;
    if (
      !selectionChanged &&
      shownNodes === prevNodesForTabStop &&
      ref === prevRefForTabStop &&
      sameArrayItems(expandedIds, prevExpandedIdsForTabStop)
    ) {
      return;
    }
    prevNodesForTabStop = shownNodes;
    prevRefForTabStop = ref;
    prevExpandedIdsForTabStop = expandedIds;

    if (rovingTabStops.size === 0) {
      // Nothing tracked yet (initial render, most commonly): no existing
      // element whose `isConnected` could still read stale, so resolve
      // synchronously — this is relied on immediately after mount.
      syncTabStop(selectionChanged);
      return;
    }

    // A tab stop is already tracked from before this update. `stableNodes`
    // (and therefore `<TreeViewNodeList nodes={stableNodes}>`) can settle
    // one flush after this callback fires, so `isConnected` could still read
    // `true` for a row the new `nodes` is in the middle of removing. Defer to
    // `tick()` so the check reflects the settled DOM.
    tick().then(() => syncTabStop(selectionChanged));
  });

  afterUpdate(syncBranches);

  onMount(() => {
    initialRenderComplete = true;
    const disconnect =
      loadChildren || loadNodes ? branchStatus.connect() : noop;
    if (loadNodes) loadBranch(ROOT_BRANCH);

    return () => {
      stopObservingBreakpoint();
      setMultiselectKeyListeners(false);
      resetTypeAheadBuffer.cancel();
      stopObserving();
      for (const job of jobs.values()) job.abort();
      jobs.clear();
      disconnect();
    };
  });

  // Assign only when the tree changes: Svelte treats every object as
  // changed, so reassigning even the same reference forces an update pass
  // over every mounted node.
  //
  // A same-reference `nodes` (the lazy-load idiom's `nodes = nodes`) may
  // hold an in-place mutation, which `sameTreeDifferentObjects` can't see:
  // it bails out on the first `prev === next`. `stableNodesFingerprint`,
  // taken when `stableNodes` last changed, tells the two apart. If the live
  // tree still matches it, the reassignment is skipped, and with it the
  // cascade from `{...child}` in `TreeViewNodeList`, which dirties every
  // descendant.
  //
  // A mutated tree is copied, not reassigned: the blocks below compare
  // `stableNodes` by reference, so handing back the same array would skip
  // rebuilding the node maps `getNode` and `showNode` read. `nodesSource`
  // remembers the array the copy came from, so its next `nodes = nodes`
  // still takes the fingerprint path.
  $: if (treeNodes === nodesSource) {
    if (!matchesFingerprint(stableNodesFingerprint, treeNodes)) {
      stableNodes = [...treeNodes];
      stableNodesFingerprint = fingerprintTree(treeNodes);
    }
  } else {
    nodesSource = treeNodes;
    if (!sameTreeDifferentObjects(stableNodes, treeNodes)) {
      stableNodes = treeNodes;
      stableNodesFingerprint = fingerprintTree(treeNodes);
    }
  }

  $: editedNodes =
    draft || pendingTexts.size > 0 || pendingDeletes.size > 0
      ? applyTreeEdits(stableNodes, {
          draft,
          texts: pendingTexts,
          deletedIds: pendingDeletes,
        })
      : stableNodes;

  $: if (editedNodes !== cachedNodes) {
    cachedNodes = editedNodes;
    const maps = buildTreeMaps(editedNodes);
    cachedNodeMap = maps.nodeMap;
    cachedParentIdById = maps.parentIdById;
    cachedChildIdsByParentId = maps.childIdsByParentId;
    // Flat list stays null until expandAll / expandNodes / collapseNodes / Ctrl+A.
    cachedFlattenedNodes = null;
    cachedIdByDomId = null;
    statusCounts.set(countStatuses(maps.nodeMap, maps.parentIdById, views));
  }

  $: rootNodes = branchNodes(editedNodes, rootId, cachedNodeMap);
  /**
   * @param {ReadonlyArray<Node>} nodes
   * @param {Node["id"] | null} rootId
   * @param {Map<Node["id"], Node> | null} nodeMap
   */
  function branchNodes(nodes, rootId, nodeMap) {
    const node = rootId === null ? undefined : nodeMap?.get(rootId);
    return node ? [node] : nodes;
  }

  // "Show 50 more" of the top level isn't part of a branch on its own.
  $: shownViews =
    rootNodes === editedNodes || !views.has(ROOT_BRANCH)
      ? views
      : new Map([...views].filter(([id]) => id !== ROOT_BRANCH));

  let prevRootId = rootId;

  /**
   * Focus that was in the tree goes to the new branch, or back to the one
   * that was shown on its own.
   * @param {Node["id"] | null} nextRootId
   */
  function handleRootChange(nextRootId) {
    if (nextRootId === prevRootId) return;
    const target = nextRootId ?? prevRootId;
    prevRootId = nextRootId;
    if (levels && nextRootId !== null) levelId = nextRootId;
    const tree = virtualConfig ? scrollContainerRef : ref;
    const hadFocus = tree?.contains(document.activeElement);
    tick().then(() => {
      const node = nextRootId === null ? null : getNode(nextRootId);
      if (node && isExpandableNode(node)) expandNode(node, true);
      if (hadFocus && target !== null) {
        showNode(target, { expand: nextRootId === null, select: false });
      }
    });
  }

  $: handleRootChange(rootId);

  /**
   * @param {Node | undefined} node
   * @param {ReadonlyArray<Node["id"]>} _expandedIds
   * @param {ReadonlyArray<Node["id"]>} _selectedIds
   * @param {ReadonlyArray<Node["id"]>} _checkedIds
   */
  function resolveMenuNode(node, _expandedIds, _selectedIds, _checkedIds) {
    return node
      ? { ...withLiveState(node), leaf: !isExpandableNode(node) }
      : null;
  }

  $: sharedMultiselect.set(isMultiselect);
  $: sharedSelectionMode.set(selectionMode);
  $: sharedEditable.set(editable);

  /** @type {ReadonlyArray<Node["id"]>} */
  let prevIndeterminateIdsPushed = indeterminateIds.slice();
  /** @type {ReadonlyArray<Node["id"]>} */
  let prevCheckedIdsPushed = checkedIds.slice();

  /** @type {ReadonlyArray<Node> | null} */
  let prevCheckboxInputNodes = null;
  /** @type {ReadonlyArray<Node["id"]> | null} */
  let prevCheckboxCheckedIds = null;
  /** @type {'node' | 'deep' | undefined} */
  let prevCheckboxCheckMode;
  /** @type {typeof NO_VIEWS | null} */
  let prevCheckboxViews = null;
  let prevShowCheckedCount = false;

  // This block also runs on updates unrelated to any of the checkbox
  // state below (it's part of a larger reactive statement that also syncs
  // `selectedIds`/`expandedIds` mirrors), so gate the `resolveCheckboxState`
  // call itself on its actual inputs, not just on the block re-running.
  // It reads `stableNodes`, not `nodes`: referencing the raw prop
  // would make the block a dependent of it, re-running (and creating a
  // "changed" `checkboxInputNodes` reading) on every `nodes` identity
  // change even when `stableNodes` did not. A node without a name yet isn't
  // part of what is checked.
  $: {
    if (selectionMode === "checkbox") {
      const checkboxInputNodes = stableNodes;
      const recount =
        checkboxInputNodes !== prevCheckboxInputNodes ||
        views !== prevCheckboxViews ||
        showCheckedCount !== prevShowCheckedCount;
      prevCheckboxViews = views;
      prevShowCheckedCount = showCheckedCount;
      if (hasCheckRules) {
        syncCheckRules(checkboxInputNodes, checkRules, recount);
        prevCheckboxInputNodes = checkboxInputNodes;
        prevCheckboxCheckedIds = checkedIds.slice();
        prevCheckboxCheckMode = undefined;
      } else if (
        recount ||
        prevCheckboxCheckedIds === null ||
        !sameArrayItems(checkedIds, prevCheckboxCheckedIds) ||
        checkMode !== prevCheckboxCheckMode
      ) {
        const seedIds =
          uncheckedUnloadedIds.size > 0
            ? dropUncheckedSubtrees(checkedIds)
            : checkedIds;
        const checkboxState = resolveCheckboxState(
          checkboxInputNodes,
          seedIds,
          {
            cascade: checkMode !== "node",
          },
        );
        const pendingIds = unloadedCheckedIds(seedIds, cachedNodeMap);
        const nextCheckedIds =
          pendingIds.length > 0
            ? [...checkboxState.checkedIds, ...pendingIds]
            : checkboxState.checkedIds;
        // Write only when the checked set changed, not its order. In Svelte
        // 5, once a component writes a prop it keeps that value over the
        // parent's later in-place edits, such as a spliced `$state` array.
        if (!sameItemSet(nextCheckedIds, new Set(checkedIds))) {
          setCheckedIds(nextCheckedIds);
        }
        setIndeterminateIds(checkboxState.indeterminateIds);
        prevCheckboxInputNodes = checkboxInputNodes;
        // Re-read `checkedIds`: `setCheckedIds` above may have just
        // reassigned it, and this should snapshot the settled value.
        prevCheckboxCheckedIds = checkedIds.slice();
        prevCheckboxCheckMode = checkMode;
        checkedIdsSet = new Set(checkedIds);
        prevCheckedIds = checkedIds.slice();
        countCheckedIds(checkboxInputNodes);
      }
    } else {
      setIndeterminateIds([]);
    }

    // External `bind:checkedIds` / `bind:indeterminateIds` updates that
    // bypass `setCheckedIds` still need the sync mirrors refreshed.
    if (!sameArrayItems(checkedIds, prevCheckedIds)) {
      checkedIdsSet = new Set(checkedIds);
      prevCheckedIds = checkedIds.slice();
    }
    if (!sameArrayItems(indeterminateIds, prevIndeterminateIds)) {
      indeterminateIdsSet = new Set(indeterminateIds);
      prevIndeterminateIds = indeterminateIds.slice();
    }

    if (!sameArrayItems(indeterminateIds, prevIndeterminateIdsPushed)) {
      prevIndeterminateIdsPushed = indeterminateIds.slice();
      indeterminateIdSet.set(new Set(indeterminateIds));
    }

    if (!sameArrayItems(checkedIds, prevCheckedIdsPushed)) {
      const wasCheckedIds = prevCheckedIdsPushed;
      prevCheckedIdsPushed = checkedIds.slice();
      checkedIdSet.set(new Set(checkedIds));

      const nextCheckedIds = checkedIds.slice();
      const nextIndeterminateIds = indeterminateIds.slice();
      const prevSet = new Set(wasCheckedIds);
      const nextSet = new Set(nextCheckedIds);
      const added = nextCheckedIds.filter((id) => !prevSet.has(id));
      const removed = wasCheckedIds.filter((id) => !nextSet.has(id));
      tick().then(() => {
        dispatch("check:change", {
          checkedIds: nextCheckedIds,
          added,
          removed,
          indeterminateIds: nextIndeterminateIds,
        });
      });
    }
  }

  /**
   * With `checkedOnly`, the nodes that were checked at any time since.
   * @type {Set<Node["id"]>}
   */
  let shownIds = new Set();
  $: if (!checkedOnly) {
    if (shownIds.size > 0) shownIds = new Set();
  } else if (
    [...checkedIds, ...indeterminateIds].some((id) => !shownIds.has(id))
  ) {
    shownIds = new Set([...shownIds, ...checkedIds, ...indeterminateIds]);
  }

  /** @type {ReadonlyArray<Node>} */
  let shownNodes = stableNodes;
  $: shownNodes = checkedOnly ? onlyNodes(rootNodes, shownIds) : rootNodes;

  // Before each statement that reads `expandedIds`: Svelte puts the block that
  // sends them to the rows ahead of those.
  $: updateSearch(searchText.trim(), shownNodes, currentMatchId);

  $: menuNode =
    hasMenu && menuNodeId !== null
      ? resolveMenuNode(
          cachedNodeMap?.get(menuNodeId),
          expandedIds,
          selectedIds,
          checkedIds,
        )
      : null;

  let scrollTop = 0;

  /** Row id that currently owns keyboard focus in the virtual path.
   * Kept separate from `activeId` so arrow moves match non-virtual
   * (focus only) while still anchoring tabindex across remounts.
   * @type {string | number | undefined}
   */
  let virtualFocusedId;

  /** Pixel height of the scroll container, measured from the DOM when
   * `containerHeight` is set to a non-numeric value (e.g. `"80%"`).
   * Falls back to a derived px value otherwise. */
  let measuredContainerHeight = 0;

  $: virtualConfig = virtualize
    ? {
        maxVisibleRows: 10,
        containerHeight: undefined,
        overscan: DEFAULT_VIRTUAL_LIST_CONFIG.overscan,
        ...(typeof virtualize === "object" ? virtualize : {}),
        itemHeight: effectiveSize === "compact" ? 24 : 32,
      }
    : null;

  // Derive from `expandedIds` (reassigned synchronously at every mutation
  // site) rather than `$expandedIdSet`. The store is only `.set()` from
  // inside a reactive block, which Svelte 3/4 doesn't track as an assignment
  // for reactive ordering — so subscribers re-run a flush late and the
  // rendered window lags one `tick()` behind expand/collapse. Reading
  // `expandedIds` keeps the index in the same flush as the change.
  //
  // Prefer the live `expandedIdsSet` mirror when it is already in sync with
  // `expandedIds` (expandNode / expandAll). Fall back to a temporary Set when
  // an external `bind:expandedIds` update has not been mirrored yet (this
  // reactive block runs before the sync block later in the file).
  //
  // This reactive statement re-runs on updates unrelated to any of its own
  // inputs, so it snapshots its actual
  // inputs and skips `createTreeVirtualIndex` — an O(n) rebuild of the
  // whole windowing index — when none of them changed. Gate on `expandedIds`
  // (the array), not the `expandedArg` passed to `createTreeVirtualIndex`:
  // every expand/collapse site reassigns `expandedIds` to a fresh array,
  // but the `expandedIdsSet` mirror it can resolve to is mutated in place
  // and would never look "changed" by reference.
  /** @type {ReadonlyArray<Node> | null} */
  let prevVirtualIndexNodes = null;
  /** @type {ReadonlyArray<Node["id"]> | null} */
  let prevVirtualIndexExpandedIds = null;
  /** @type {typeof NO_VIEWS | null} */
  let prevVirtualIndexViews = null;
  /** @type {ReturnType<typeof createTreeVirtualIndex<any>> | null} */
  let virtualIndex = null;
  $: {
    if (!virtualConfig) {
      virtualIndex = null;
      prevVirtualIndexNodes = null;
      prevVirtualIndexExpandedIds = null;
    } else if (
      shownNodes !== prevVirtualIndexNodes ||
      shownViews !== prevVirtualIndexViews ||
      prevVirtualIndexExpandedIds === null ||
      !sameArrayItems(expandedIds, prevVirtualIndexExpandedIds)
    ) {
      const expandedArg = sameArrayItems(expandedIds, prevExpandedIds)
        ? expandedIdsSet
        : new Set(expandedIds);
      virtualIndex = createTreeVirtualIndex(
        shownNodes,
        expandedArg,
        shownViews,
      );
      prevVirtualIndexViews = shownViews;
      prevVirtualIndexNodes = shownNodes;
      prevVirtualIndexExpandedIds = expandedIds.slice();
    }
  }

  /** CSS height value applied to the scroll container. Strings pass through;
   * numbers/undefined become px. */
  $: containerHeightStyle = virtualConfig
    ? typeof virtualConfig.containerHeight === "string"
      ? virtualConfig.containerHeight
      : `${virtualConfig.containerHeight ?? virtualConfig.maxVisibleRows * virtualConfig.itemHeight}px`
    : undefined;

  /** Pixel height used for windowing math. */
  function getVirtualContainerHeight() {
    if (!virtualConfig) return 0;
    if (typeof virtualConfig.containerHeight === "number") {
      return virtualConfig.containerHeight;
    }
    if (typeof virtualConfig.containerHeight === "string") {
      return (
        measuredContainerHeight ||
        virtualConfig.maxVisibleRows * virtualConfig.itemHeight
      );
    }
    return virtualConfig.maxVisibleRows * virtualConfig.itemHeight;
  }

  // If the visible list shrinks (e.g. filter removed rows the user had
  // scrolled past, or many parents collapsed), the previous scrollTop can
  // exceed the new max — leaving the windowing math with `startIndex` past
  // the end of the list and the tree appearing blank. Clamp back to the
  // last valid scroll position.
  $: if (virtualConfig && virtualIndex && scrollContainerRef) {
    const containerHeight = getVirtualContainerHeight();
    const maxTop = Math.max(
      0,
      virtualIndex.totalCount * virtualConfig.itemHeight - containerHeight,
    );
    if (scrollTop > maxTop) {
      scrollTop = maxTop;
      scrollContainerRef.scrollTop = maxTop;
    }
  }

  /**
   * @param {{ itemHeight: number; overscan: number } | null} virtualConfig
   * @param {ReturnType<typeof createTreeVirtualIndex<any>> | null} virtualIndex
   * @param {number} scrollTop
   */
  function resolveVirtualData(virtualConfig, virtualIndex, scrollTop) {
    if (!virtualConfig || !virtualIndex) return null;
    const itemHeight = virtualConfig.itemHeight;
    const containerHeight = getVirtualContainerHeight();
    const totalHeight = virtualIndex.totalCount * itemHeight;
    const maxScroll = Math.max(0, totalHeight - containerHeight);
    const clampedScrollTop = Math.min(Math.max(0, scrollTop), maxScroll);
    const { startIndex, endIndex } = getVisibleRange({
      scrollTop: clampedScrollTop,
      itemHeight,
      containerHeight,
      itemCount: virtualIndex.totalCount,
      overscan: virtualConfig.overscan,
    });
    return {
      visibleItems: virtualIndex.collectRows(startIndex, endIndex),
      startIndex,
      endIndex,
      offsetY: startIndex * itemHeight,
      totalHeight,
    };
  }
  $: virtualData = resolveVirtualData(virtualConfig, virtualIndex, scrollTop);

  /** Observe the scroll container so percentage / relative heights
   * (`containerHeight: "80%"`) translate into a usable pixel value for
   * windowing math. Disconnect when virtualization is off or height is
   * no longer a relative string. */
  let stopObserving = noop;
  $: {
    stopObserving();
    stopObserving = noop;
    if (
      virtualConfig &&
      typeof virtualConfig.containerHeight === "string" &&
      scrollContainerRef
    ) {
      if (typeof ResizeObserver === "undefined") {
        measuredContainerHeight = scrollContainerRef.clientHeight;
      } else {
        stopObserving = observeResize(scrollContainerRef, (entry) => {
          measuredContainerHeight = entry.contentRect.height;
        });
      }
    } else if (!virtualConfig) {
      measuredContainerHeight = 0;
    }
  }

  // Rows that stay free below the parents, however short the tree is.
  const MIN_ROWS_BELOW_STICKY = 3;

  /**
   * @param {boolean | number} stickyParents
   * @param {{ itemHeight: number } | null} virtualConfig
   */
  function resolveStickyMax(stickyParents, virtualConfig) {
    if (!stickyParents || !virtualConfig) return 0;
    const rows = Math.floor(
      getVirtualContainerHeight() / virtualConfig.itemHeight,
    );
    return Math.min(
      stickyParents === true ? 3 : stickyParents,
      // One more line counts the parents that don't fit.
      rows - MIN_ROWS_BELOW_STICKY - 1,
    );
  }

  $: stickyMax = resolveStickyMax(stickyParents, virtualConfig);
  $: sticky =
    virtualConfig && virtualIndex && stickyMax > 0
      ? getStickyParents({
          getPathAt: virtualIndex.getPathAt,
          scrollTop,
          itemHeight: virtualConfig.itemHeight,
          max: stickyMax,
        })
      : null;
  $: stickyHeight = sticky
    ? sticky.lines * (virtualConfig?.itemHeight ?? 0)
    : 0;

  /**
   * The highest position that keeps a row clear of the parents above it.
   * @param {number} index
   */
  function topBelowSticky(index) {
    if (!virtualConfig) return 0;
    const depth =
      stickyMax > 0 ? (virtualIndex?.getRowAt(index)?.depth ?? 0) : 0;
    return Math.max(
      0,
      (index - stickyLines(depth, stickyMax)) * virtualConfig.itemHeight,
    );
  }

  /**
   * Goes to the row of a parent at the top of the tree.
   * @param {Node} node
   */
  function showStickyParent(node) {
    if (!virtualIndex) return;
    const index = virtualIndex.findIndexById(node.id);
    if (index < 0) return;
    virtualSetScrollTop(topBelowSticky(index));
    if (!node.disabled) focusVirtualRowById(node.id);
  }

  // A checkbox tree checks nodes, which isn't the selection.
  $: virtualSelectedId = resolveVirtualSelectedId(
    virtualIndex,
    activeId,
    isCheckboxMode ? [] : selectedIds,
  );
  $: virtualTabAnchorId = resolveVirtualTabAnchorId(
    virtualConfig,
    virtualIndex,
    virtualData,
    virtualFocusedId,
    virtualSelectedId,
  );

  /**
   * Set both the DOM scrollTop and the reactive mirror so the windowed
   * slice updates synchronously (the browser's scroll event is async, and
   * jsdom doesn't fire one at all on programmatic assignment).
   * @param {number} top
   */
  function virtualSetScrollTop(top) {
    if (!scrollContainerRef) return;
    scrollContainerRef.scrollTop = top;
    scrollTop = top;
  }

  /**
   * If the focused virtual row unmounted (mouse/scrollbar scroll), park
   * focus on the scroll container so the next Arrow key still works.
   */
  function preserveVirtualFocusAfterScroll() {
    if (!scrollContainerRef) return;
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return;
    if (!scrollContainerRef.contains(active)) {
      // Focus already left the tree (e.g. body after unmount).
      if (
        active === document.body ||
        !document.body.contains(active) ||
        !active.isConnected
      ) {
        scrollContainerRef.focus({ preventScroll: true });
      }
      return;
    }
    // Still inside the tree but might be a detached orphan in some envs.
    if (!active.isConnected) {
      scrollContainerRef.focus({ preventScroll: true });
    }
  }

  /** @param {Event & { currentTarget: HTMLElement }} event */
  function handleVirtualScroll(event) {
    scrollTop = event.currentTarget.scrollTop;
    // Only recover focus when the tree already owned it at scroll start.
    // Otherwise incidental wheel scroll would steal focus from body / elsewhere.
    const active = document.activeElement;
    const hadTreeFocus =
      active instanceof HTMLElement &&
      scrollContainerRef != null &&
      (active === scrollContainerRef || scrollContainerRef.contains(active));
    if (!hadTreeFocus) return;
    // Wait a microtask so Svelte can unmount off-window rows first.
    tick().then(preserveVirtualFocusAfterScroll);
  }

  /**
   * Scroll a virtual row into view. Callers schedule this on a `tick`, so the
   * virtual index already reflects the ancestors `showNode` expanded.
   * @param {string | number} targetId
   * @returns {boolean} Whether the row exists in the virtual index.
   */
  function scrollVirtualRowIntoView(targetId) {
    if (!virtualConfig || !virtualIndex || !scrollContainerRef) return false;

    const index = virtualIndex.findIndexById(targetId);
    if (index < 0) return false;

    // The event of a scroll comes a frame later, and would hide the row.
    scrollTop = scrollContainerRef.scrollTop;
    const nextScrollTop = scrollHighlightedIntoView({
      highlightedIndex: index,
      currentScrollTop: scrollTop,
      itemCount: virtualIndex.totalCount,
      itemHeight: virtualConfig.itemHeight,
      containerHeight: getVirtualContainerHeight(),
      // Overscan rows are mounted but offscreen, so require true visibility.
      overscan: 0,
    });
    const top = index * virtualConfig.itemHeight;
    if (top < scrollTop + stickyHeight || nextScrollTop !== null) {
      virtualSetScrollTop(
        stickyMax > 0
          ? Math.min(nextScrollTop ?? scrollTop, topBelowSticky(index))
          : (nextScrollTop ?? scrollTop),
      );
    }
    return true;
  }

  /**
   * Scroll a virtual row into view and focus it.
   * @param {string | number} targetId
   */
  function focusVirtualRowById(targetId) {
    if (!scrollVirtualRowIntoView(targetId)) return;

    virtualFocusedId = targetId;

    tick().then(() => {
      /** @type {HTMLElement | null | undefined} */ (
        scrollContainerRef?.querySelector(treeRowIdSelector(targetId))
      )?.focus();
    });
  }

  /**
   * Tab into a tree whose row to go to isn't mounted lands on the first row of
   * the window. Goes on to the right one, before the first row hears of it.
   * @param {FocusEvent} event
   */
  function handleVirtualFocus(event) {
    const row = event.target;
    const id = virtualFocusedId ?? virtualSelectedId;
    const index =
      id === undefined ? -1 : (virtualIndex?.findIndexById(id) ?? -1);
    if (
      id === undefined ||
      index < 0 ||
      virtualIndex?.getRowAt(index)?.node.disabled ||
      id === virtualTabAnchorId ||
      !(row instanceof Element) ||
      !row.matches(".bx--tree-node:focus-visible") ||
      (event.relatedTarget instanceof Element &&
        scrollContainerRef?.contains(event.relatedTarget))
    ) {
      return;
    }
    event.stopPropagation();
    focusVirtualRowById(id);
  }

  /** Cancels stale focus from overlapping async `virtualMoveTo` calls
   * (e.g. multi-character type-ahead). */
  let virtualMoveGen = 0;

  /** @param {number} index */
  async function virtualMoveTo(index) {
    if (
      !virtualConfig ||
      !virtualIndex ||
      index < 0 ||
      index >= virtualIndex.totalCount
    )
      return;
    const target = virtualIndex.getRowAt(index);
    if (!target) return;
    const gen = ++virtualMoveGen;
    // Match non-virtual arrows: move focus only, do not mutate activeId.
    virtualFocusedId = target.node.id;
    const top = index * virtualConfig.itemHeight;
    if (top < scrollTop + stickyHeight) {
      virtualSetScrollTop(topBelowSticky(index));
    } else if (
      top + virtualConfig.itemHeight >
      scrollTop + getVirtualContainerHeight()
    ) {
      virtualSetScrollTop(
        top + virtualConfig.itemHeight - getVirtualContainerHeight(),
      );
    }
    await tick();
    if (gen !== virtualMoveGen) return;
    /** @type {HTMLElement | null | undefined} */ (
      scrollContainerRef?.querySelector(treeRowIdSelector(target.node.id))
    )?.focus();
  }

  /**
   * Type-ahead against the virtual index. Off-window rows match on
   * `node.text` (DOM textContent is unavailable when unmounted).
   * @param {KeyboardEvent} event
   * @param {number} activeIdx
   * @returns {boolean}
   */
  function handleVirtualTypeAhead(event, activeIdx) {
    if (!virtualIndex || !isTypeaheadKey(event)) return false;

    const query = pushTypeAheadChar(event);
    const count = virtualIndex.totalCount;
    if (count === 0) return true;

    const startIndex = Math.max(activeIdx, 0);
    for (let offset = 1; offset <= count; offset++) {
      const candidateIndex = (startIndex + offset) % count;
      const row = virtualIndex.getRowAt(candidateIndex);
      if (!row || row.node.disabled) continue;
      const label = String(row.node.text ?? "")
        .trim()
        .toLowerCase();
      if (label.startsWith(query)) {
        virtualMoveTo(candidateIndex);
        break;
      }
    }
    return true;
  }

  /** @param {KeyboardEvent} event */
  function handleVirtualKeydown(event) {
    stopTreeKey(event);
    if (!virtualConfig || !virtualIndex) return;

    // When focus sits on the scroll container after a row unmounted, resume
    // from virtualFocusedId / first enabled row.
    const rowTarget =
      event.target instanceof Element
        ? event.target.closest(`[${TREE_ROW_ID_ATTR}]`)
        : null;
    let activeIdx = -1;
    if (rowTarget) {
      const id = rowTarget.getAttribute(TREE_ROW_ID_ATTR);
      activeIdx = virtualIndex.findIndexById(/** @type {string} */ (id));
    } else if (event.target === scrollContainerRef) {
      if (virtualFocusedId != null && virtualFocusedId !== "") {
        activeIdx = virtualIndex.findIndexById(virtualFocusedId);
      }
      if (activeIdx < 0) {
        for (let i = 0; i < virtualIndex.totalCount; i++) {
          const row = virtualIndex.getRowAt(i);
          if (row && !row.node.disabled) {
            activeIdx = i;
            break;
          }
        }
      }
    }
    if (activeIdx < 0) return;
    const item = virtualIndex.getRowAt(activeIdx);
    if (!item) return;

    if (handleMenuKey(event, rowTarget, item.node)) return;
    if (handleMoveKey(event, item.node)) return;

    if (handleSearchKey(event)) return;

    if (event.key === "F2") {
      if (isNodeEditable(item.node)) {
        event.preventDefault();
        startEdit(item.node);
      }
      return;
    }

    if (event.key === "F8") {
      const from = item.node.branchRow ? undefined : item.node.id;
      if (goToProblem(event.shiftKey ? -1 : 1, from)) event.preventDefault();
      return;
    }

    if (handleVirtualTypeAhead(event, activeIdx)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (
      item.node.branchRow &&
      (event.key === "Enter" || event.key === " " || event.key === "ArrowRight")
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key !== "ArrowRight") activateBranchRow(item.node);
      return;
    }

    /** @param {number} from @param {1 | -1} dir */
    function nextEnabled(from, dir) {
      let i = from;
      while (
        i >= 0 &&
        i <
          /** @type {NonNullable<typeof virtualIndex>} */ (virtualIndex)
            .totalCount
      ) {
        const row = /** @type {NonNullable<typeof virtualIndex>} */ (
          virtualIndex
        ).getRowAt(i);
        if (row && !row.node.disabled) return i;
        i += dir;
      }
      return -1;
    }

    const isHomeOrEnd = event.key === "Home" || event.key === "End";
    const isSelectAll =
      isMultiselect &&
      (event.code === "KeyA" || event.key === "a" || event.key === "A") &&
      (event.ctrlKey || event.metaKey);

    if (isHomeOrEnd || isSelectAll) {
      /** @type {Array<string | number>} */
      const nodeIds = [];

      if (isHomeOrEnd) {
        event.preventDefault();
        event.stopPropagation();
        const targetIdx =
          event.key === "Home"
            ? nextEnabled(0, 1)
            : nextEnabled(virtualIndex.totalCount - 1, -1);
        if (
          isMultiselect &&
          event.shiftKey &&
          (event.ctrlKey || event.metaKey) &&
          targetIdx >= 0
        ) {
          const from = Math.min(activeIdx, targetIdx);
          const to = Math.max(activeIdx, targetIdx);
          for (let i = from; i <= to; i++) {
            const row = virtualIndex.getRowAt(i);
            if (row && !row.node.disabled && !row.node.branchRow) {
              nodeIds.push(row.node.id);
            }
          }
          setSelectedIds([...new Set(selectedIds.concat(nodeIds))]);
        }
        if (targetIdx >= 0) virtualMoveTo(targetIdx);
        return;
      }

      if (isSelectAll) {
        event.preventDefault();
        event.stopPropagation();
        for (let i = 0; i < virtualIndex.totalCount; i++) {
          const row = virtualIndex.getRowAt(i);
          if (row && !row.node.disabled && !row.node.branchRow) {
            nodeIds.push(row.node.id);
          }
        }
        setSelectedIds([...new Set(selectedIds.concat(nodeIds))]);
        return;
      }
    }

    switch (treeKey(event)) {
      case "ArrowDown": {
        event.preventDefault();
        event.stopPropagation();
        const next = nextEnabled(activeIdx + 1, 1);
        if (next >= 0) {
          virtualMoveTo(next);
          if (isShiftArrowSelect(event)) {
            const row = virtualIndex.getRowAt(next);
            if (row && !row.node.branchRow) shiftArrowToggle(row.node);
          }
        }
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        event.stopPropagation();
        const prev = nextEnabled(activeIdx - 1, -1);
        if (prev >= 0) {
          virtualMoveTo(prev);
          if (isShiftArrowSelect(event)) {
            const row = virtualIndex.getRowAt(prev);
            if (row && !row.node.branchRow) shiftArrowToggle(row.node);
          }
        }
        break;
      }
      case "ArrowRight": {
        if (!item.hasChildren) break;
        event.preventDefault();
        event.stopPropagation();
        if ($expandedIdSet.has(item.node.id)) {
          // Already expanded: focus the first child. A branch that is empty
          // or still loading has none.
          const next = nextEnabled(activeIdx + 1, 1);
          if (virtualIndex.getRowAt(next)?.parentId === item.node.id) {
            virtualMoveTo(next);
          }
        } else {
          expandNode(item.node, true);
          toggleNode(item.node);
        }
        break;
      }
      case "ArrowLeft": {
        event.preventDefault();
        event.stopPropagation();
        if (item.hasChildren && $expandedIdSet.has(item.node.id)) {
          expandNode(item.node, false);
          toggleNode(item.node);
        } else if (item.parentId != null) {
          const parentIdx = virtualIndex.findIndexById(item.parentId);
          if (parentIdx >= 0) virtualMoveTo(parentIdx);
        }
        break;
      }
      case "Enter":
      case " ": {
        if (item.node.disabled) break;
        // Enter on a focused link row: let the browser follow `href`. Its
        // synthesized click reaches the anchor's `on:click`, which calls
        // `clickNode`.
        if (
          event.key === "Enter" &&
          event.target instanceof HTMLAnchorElement &&
          event.target.hasAttribute("href")
        ) {
          event.stopPropagation();
          break;
        }
        event.preventDefault();
        event.stopPropagation();
        // Match recursive TreeViewNodeList: Space only activates (check /
        // select); Enter also toggles expansion on parents.
        if (event.key === "Enter" && item.hasChildren) {
          expandNode(item.node, !$expandedIdSet.has(item.node.id));
          toggleNode(item.node);
        }
        clickNode(item.node, event);
        break;
      }
    }
  }

  let prevActiveIdForAutoCollapse = activeId;

  let stopObservingBreakpoint = noop;
  /** @type {import("../Breakpoint/breakpoints.js").BreakpointSize | undefined} */
  let breakpoint;
  /** @type {{ focusRow: (id: Node["id"]) => void; scrollToRow: (id: Node["id"]) => void } | null} */
  let levelsView = null;
  /** @type {HTMLDivElement | null} */
  let levelsRef = null;
  /**
   * From the top down to the level that shows, to find what is left of it.
   * @type {ReadonlyArray<Node["id"]>}
   */
  let levelPathIds = [];
  let wasLevels = false;
  let activeIdAtLeave = activeId;

  // After mount, so hydration starts from the server's tree. Not in a reactive
  // statement: Svelte 3 and 4 can run those that read `breakpoint` before it.
  afterUpdate(() => observeLevels(levelsBelow !== undefined));

  $: levelsFit =
    levelsBelow !== undefined &&
    breakpoint !== undefined &&
    breakpoints[breakpoint] < breakpoints[levelsBelow] &&
    !isMultiselect &&
    !isCheckboxMode;
  $: if (levelsFit) lazyTreeViewLevels.load();
  $: levels = levelsFit && $lazyTreeViewLevels !== null;
  $: if (levels !== wasLevels) {
    wasLevels = levels;
    if (levels) {
      closeEdit();
      if (levelId === undefined || activeId !== activeIdAtLeave) {
        levelId = parentLevelOf($shownMatchId ?? activeId);
      }
      if (rootId !== null && !isInRoot(levelId)) levelId = rootId;
    } else {
      activeIdAtLeave = activeId;
      scrollTop = 0;
    }
  }
  $: levelPath = levels ? resolveLevelPath(levelId, editedNodes) : [];
  /** @type {Node | undefined} */
  let levelBranch;
  $: levelBranch = levelPath[levelPath.length - 1];
  $: levelView = levels
    ? views.get(levelBranch ? levelBranch.id : ROOT_BRANCH)
    : undefined;

  /** @param {boolean} enabled */
  function observeLevels(enabled) {
    if (enabled === (stopObservingBreakpoint !== noop)) return;
    stopObservingBreakpoint();
    stopObservingBreakpoint = enabled
      ? observeBreakpoint((size) => (breakpoint = size))
      : noop;
  }

  /** @param {Node["id"] | null} id */
  function isInRoot(id) {
    if (rootId === null || id === rootId) return true;
    return (
      id !== null && getAncestorIds(id, cachedParentIdById).includes(rootId)
    );
  }

  /**
   * @param {Node["id"]} id
   * @returns {Node["id"] | null}
   */
  function parentLevelOf(id) {
    return getAncestorIds(id, cachedParentIdById).pop() ?? null;
  }

  /**
   * The branches down to the level. A level that `nodes` no longer has gives
   * way to the nearest branch above it that is left.
   * @param {Node["id"] | null | undefined} id
   * @param {ReadonlyArray<Node>} _nodes
   * @returns {Node[]}
   */
  function resolveLevelPath(id, _nodes) {
    let levelNodeId = id ?? null;
    if (levelNodeId !== null && !cachedNodeMap?.has(levelNodeId)) {
      const left = levelPathIds.filter((item) => cachedNodeMap?.has(item));
      if (levelPathIds.includes(levelNodeId)) {
        levelId = left[left.length - 1] ?? null;
      }
      levelNodeId = left[left.length - 1] ?? null;
    }
    levelPathIds =
      levelNodeId === null
        ? []
        : [...getAncestorIds(levelNodeId, cachedParentIdById), levelNodeId];
    return getNodes(levelPathIds);
  }

  /** @param {CustomEvent<{ id: string | number | null }>} event */
  function handleLevel({ detail: { id } }) {
    levelId = id;
    // Up from a branch on its own, to the rest of the tree.
    if (!isInRoot(id)) rootId = null;
    const node = id === null ? null : getNode(id);
    if (node) {
      for (const ancestorId of getAncestorIds(node.id, cachedParentIdById)) {
        if (!expandedIdsSet.has(ancestorId)) {
          expandNode(/** @type {Node} */ (getNode(ancestorId)), true);
        }
      }
      if (!expandedIdsSet.has(node.id)) {
        expandNode(node, true);
        toggleNode(node);
      }
    }
    dispatch("level", { id });
  }

  $: {
    if (!sameArrayItems(expandedIds, prevExpandedIds)) {
      expandedIdsSet = new Set(expandedIds);
      prevExpandedIds = expandedIds.slice();
    }

    // Catches `selectedIds` reassignments that didn't go through
    // `setSelectedIds` (e.g. an external `bind:selectedIds` update).
    if (!sameArrayItems(selectedIds, prevSelectedIds)) {
      selectedIdsSet = new Set(selectedIds);
      prevSelectedIds = selectedIds.slice();
    }

    // `autoCollapse` should also be triggered when activeId changes programmatically.
    if (autoCollapse && activeId !== prevActiveIdForAutoCollapse) {
      prevActiveIdForAutoCollapse = activeId;

      if (cachedNodeMap?.has(activeId)) {
        const ancestorIds = getAncestorIds(activeId, cachedParentIdById);

        // For each ancestor, collapse its siblings.
        for (const ancestorId of ancestorIds) {
          const siblingIds = getCachedSiblingIds(ancestorId);
          for (const siblingId of siblingIds) {
            expandedIdsSet.delete(siblingId);
          }
          expandedIdsSet.add(ancestorId);
        }

        expandedIds = Array.from(expandedIdsSet);
        prevExpandedIds = expandedIds.slice();
      }
    }

    if (activeId !== prevActiveIdPushed) {
      if (activeId !== gestureActiveId) gestureActiveId = undefined;
      prevActiveIdPushed = activeId;
      activeNodeId.set(activeId);
    }
    if (!sameArrayItems(selectedIds, prevSelectedIdsPushed)) {
      const wasSelectedIds = prevSelectedIdsPushed;
      prevSelectedIdsPushed = selectedIds.slice();
      selectedIdSet.set(new Set(selectedIds));
      selectedNodeIds.set(selectedIds);

      const nextSelectedIds = selectedIds.slice();
      const prevSet = new Set(wasSelectedIds);
      const nextSet = new Set(nextSelectedIds);
      const added = nextSelectedIds.filter((id) => !prevSet.has(id));
      const removed = wasSelectedIds.filter((id) => !nextSet.has(id));
      tick().then(() => {
        dispatch("select:change", {
          selectedIds: nextSelectedIds,
          added,
          removed,
        });
      });
    }
    if (!sameArrayItems(expandedIds, prevExpandedIdsPushed)) {
      const wasExpandedIds = prevExpandedIdsPushed;
      prevExpandedIdsPushed = expandedIds.slice();
      expandedIdSet.set(expandedIdsSet);
      expandedNodeIds.set(expandedIds);

      const nextExpandedIds = expandedIds.slice();
      const prevSet = new Set(wasExpandedIds);
      const nextSet = new Set(nextExpandedIds);
      const added = nextExpandedIds.filter((id) => !prevSet.has(id));
      const removed = wasExpandedIds.filter((id) => !nextSet.has(id));
      tick().then(() => {
        dispatch("toggle:change", {
          expandedIds: nextExpandedIds,
          added,
          removed,
        });
      });
    }
  }

  /**
   * @param {ReadonlyArray<Node>} nodes
   * @param {...unknown} _state What `withLiveState` reads
   */
  function toLevelNodes(nodes, ..._state) {
    return nodes.map((node) => ({
      ...withLiveState(node),
      leaf: !isExpandableNode(node),
    }));
  }

  $: levelNodes = levels
    ? toLevelNodes(
        levelBranch
          ? /** @type {Node[]} */ (levelBranch.nodes ?? [])
          : editedNodes,
        expandedIds,
        selectedIds,
      )
    : [];
</script>

{#if !hideLabel && !(levels && !isTopEmpty && !$$slots.labelChildren)}
  <label id={labelId} class:bx--label={true}>
    <slot name="labelChildren">{labelText}</slot>
  </label>
{/if}

<!-- `virtualIndex` and `virtualData` are set whenever `virtualConfig` is. -->
{#if isTopEmpty && topView}
  <div
    {...$$restProps}
    {id}
    bind:this={topRef}
    tabindex="-1"
    aria-busy={topView.busy ? "true" : undefined}
    class:bx--tree__top={true}
    class:bx--tree__top--message={topKind !== "placeholder" &&
      topKind !== "loading"}
  >
    {#if topKind === "failed"}
      <p>
        <ErrorFilled class="bx--tree-node__fault-icon" />
        {$branchText("treeLoadFailed", { name: treeName })}
      </p>
      <button
        type="button"
        class:bx--link={true}
        on:click={() => {
          topRef?.focus();
          loadBranch(ROOT_BRANCH);
        }}
      >
        {$branchText("tryAgain", {})}
      </button>
    {:else if topKind === "empty"}
      <p>{topEmptyText}</p>
    {:else}
      <TreeViewSkeleton hideLabel size={effectiveSize} />
    {/if}
  </div>
{:else if levels}
  <svelte:component
    this={$lazyTreeViewLevels}
    {...$$restProps}
    bind:this={levelsView}
    bind:ref={levelsRef}
    {id}
    path={levelPath}
    nodes={levelNodes}
    {activeId}
    {labelText}
    hideLabel={hideLabel || $$slots.labelChildren}
    {badgeSlot}
    {detailsText}
    {backText}
    {levelsText}
    emptyText={levelBranch
      ? (levelBranch.emptyText ?? $branchText("empty", {}))
      : topEmptyText}
    rows={levelView?.rows ?? []}
    total={levelView?.total ?? 0}
    pick={clickNode}
    on:level={handleLevel}
    let:node
  >
    <slot {node} match={matchOf($search, $shownMatchId, { id: node.id })}
      >{#if $search?.ranges.has(node.id)}<TreeViewMark
          text={node.text}
          range={$search.ranges.get(node.id)}
          current={node.id === $shownMatchId}
        />{:else}{node.text}{/if}</slot
    >
    <svelte:fragment slot="badgeChildren" let:node>
      <slot name="badgeChildren" {node} />
    </svelte:fragment>
  </svelte:component>
{:else if virtualConfig && virtualIndex && virtualData}
  <ul
    {...$$restProps}
    {id}
    role="tree"
    bind:this={scrollContainerRef}
    tabindex="-1"
    class:bx--tree={true}
    class:bx--tree--menu={hasMenu}
    class:bx--tree--movable={movable && $lazyTreeViewMove !== null}
    class:bx--tree--default={effectiveSize === "default"}
    class:bx--tree--compact={effectiveSize === "compact"}
    class:bx--tree--multiselect={isMultiselect}
    class:bx--tree--checkbox={isCheckboxMode}
    class:bx--tree--multiselect-modifier={isMultiselect &&
      multiselectModifierActive}
    style="height: {containerHeightStyle}; overflow-y: auto;"
    style:overflow-anchor={views.size > 0 ? "none" : undefined}
    style:scroll-padding-block-start={stickyHeight > 0
      ? `${stickyHeight}px`
      : undefined}
    aria-label={$$restProps["aria-label"] ??
      (hideLabel ? labelText : undefined)}
    aria-labelledby={$$restProps["aria-labelledby"] ??
      (hideLabel || $$restProps["aria-label"] ? undefined : labelId)}
    aria-multiselectable={isMultiselect || isCheckboxMode ? "true" : undefined}
    on:mousedown|capture={syncModifierFromEvent}
    on:selectstart|capture={handleMultiselectSelectStart}
    on:focus|capture={handleVirtualFocus}
    on:scroll={handleVirtualScroll}
    on:contextmenu={handleContextMenu}
    on:keydown
    on:keydown={handleVirtualKeydown}
  >
    {#if sticky && sticky.lines > 0}
      <TreeViewStickyParents
        rows={sticky.rows}
        hiddenText={sticky.hidden > 0 ? levelsAboveText(sticky.hidden) : ""}
        hiddenParent={cachedNodeMap?.get(sticky.rows[0].parentId)}
        itemHeight={virtualConfig.itemHeight}
        show={showStickyParent}
        let:node
      >
        <slot {node} match={matchOf($search, $shownMatchId, node)}
          >{#if $search?.ranges.has(node.id)}<TreeViewMark
              text={node.text}
              range={$search.ranges.get(node.id)}
              current={node.id === $shownMatchId}
            />{:else}{node.text}{/if}</slot
        >
        <svelte:fragment slot="badgeChildren" let:node>
          <slot name="badgeChildren" {node} />
        </svelte:fragment>
      </TreeViewStickyParents>
    {/if}
    {#if virtualData.offsetY > 0}
      <li aria-hidden="true" style:height="{virtualData.offsetY}px"></li>
    {/if}
    {#each virtualData.visibleItems as row (row.node.id)}
      {#if row.node.branchRow}
        <TreeViewBranchRow
          row={row.node}
          level={row.depth + 1}
          itemHeight={virtualConfig.itemHeight}
          isTabAnchor={row.node.id === virtualTabAnchorId}
        />
      {:else}
        <TreeViewNodeVirtual
          item={row}
          itemHeight={virtualConfig.itemHeight}
          isTabAnchor={row.node.id === virtualTabAnchorId}
          let:node
        >
          <slot {node} match={matchOf($search, $shownMatchId, node)}
            >{#if $search?.ranges.has(node.id)}<TreeViewMark
                text={node.text}
                range={$search.ranges.get(node.id)}
                current={node.id === $shownMatchId}
              />{:else}{node.text}{/if}</slot
          >
          <svelte:fragment slot="badgeChildren" let:node>
            <slot name="badgeChildren" {node} />
          </svelte:fragment>
        </TreeViewNodeVirtual>
      {/if}
    {/each}
    {#if virtualData.endIndex < virtualIndex.totalCount}
      <li
        aria-hidden="true"
        style:height="{virtualData.totalHeight -
          virtualData.endIndex * virtualConfig.itemHeight}px"
      ></li>
    {/if}
  </ul>
{:else}
  <ul
    {...$$restProps}
    {id}
    role="tree"
    bind:this={ref}
    class:bx--tree={true}
    class:bx--tree--menu={hasMenu}
    class:bx--tree--movable={movable && $lazyTreeViewMove !== null}
    class:bx--tree--default={effectiveSize === "default"}
    class:bx--tree--compact={effectiveSize === "compact"}
    class:bx--tree--multiselect={isMultiselect}
    class:bx--tree--checkbox={isCheckboxMode}
    class:bx--tree--multiselect-modifier={isMultiselect &&
      multiselectModifierActive}
    aria-label={$$restProps["aria-label"] ??
      (hideLabel ? labelText : undefined)}
    aria-labelledby={$$restProps["aria-labelledby"] ??
      (hideLabel || $$restProps["aria-label"] ? undefined : labelId)}
    aria-multiselectable={isMultiselect || isCheckboxMode ? "true" : undefined}
    on:mousedown|capture={syncModifierFromEvent}
    on:selectstart|capture={handleMultiselectSelectStart}
    on:contextmenu={handleContextMenu}
    on:keydown
    on:keydown={handleKeydown}
  >
    <TreeViewNodeList root nodes={shownNodes} let:node>
      <slot {node} match={matchOf($search, $shownMatchId, node)}
        >{#if $search?.ranges.has(node.id)}<TreeViewMark
            text={node.text}
            range={$search.ranges.get(node.id)}
            current={node.id === $shownMatchId}
          />{:else}{node.text}{/if}</slot
      >
      <svelte:fragment slot="childNodes" let:node>
        <slot name="childNodes" {node} />
      </svelte:fragment>
      <svelte:fragment slot="badgeChildren" let:node>
        <slot name="badgeChildren" {node} />
      </svelte:fragment>
    </TreeViewNodeList>
  </ul>
{/if}

{#if hasMenu}
  <TreeViewMenu
    bind:this={rowMenu}
    labelText={menuNode ? menuText(menuNode) : ""}
    on:close={() => openMenuId.set(null)}
  >
    {#if menuNode}
      <slot name="menu" node={menuNode} />
    {/if}
  </TreeViewMenu>
{/if}

{#if movable && $lazyTreeViewMove}
  <svelte:component
    this={$lazyTreeViewMove}
    bind:this={moveView}
    tree={levels ? null : virtualConfig ? scrollContainerRef : ref}
    model={moveModel}
    {rootId}
    {ordered}
    {canMove}
    text={$branchText}
    {treeName}
  />
{/if}

<TreeViewNameTooltip tree={virtualConfig ? scrollContainerRef : ref} />
