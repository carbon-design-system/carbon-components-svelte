<script>
  /**
   * Moves the nodes of a tree, by dragging, with cut and paste, and from
   * code. It loads once a tree is `movable`.
   */

  /**
   * The tree, or `null` while it shows one level at a time.
   * @type {HTMLElement | null}
   */
  export let tree = null;

  /**
   * What it needs from the tree.
   * @type {import("../utils/tree-move.js").TreeMoveModel}
   */
  export let model;

  /**
   * The branch that the tree shows, or `null` for all of it.
   * @type {string | number | null}
   */
  export let rootId = null;

  /** Set to `true` when a node can go between two others. */
  export let ordered = false;

  /** @type {((node: any, parent: any) => boolean | string) | undefined} */
  export let canMove = undefined;

  /** @type {(id: any, params: { name?: string; parent?: string }) => string} */
  export let text;

  /** The name of the top level. */
  export let treeName = "";

  import { onMount, tick } from "svelte";
  import Portal from "../Portal/Portal.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { pressDrag } from "../utils/press-drag.js";
  import { dropOnRow, indexByName, isBranch } from "../utils/tree-move.js";
  import { lazyTreeViewMoveDialog } from "./lazy-tree-view-move.js";
  import { TREE_ROW_ID_ATTR, treeRowIdSelector } from "./tree-row-id.js";

  /** How long the pointer rests on a closed branch before it opens. */
  const OPEN_DELAY_MS = 500;
  /** The space between the pointer and the label that follows it. */
  const LABEL_GAP = 12;

  const announcer = createAnnouncerChannel(() => tree);

  /** @type {string | number | null} */
  let cutId = null;
  /**
   * The moves that can be undone.
   * @type {Array<{ id: string | number; from: { parentId: string | number | null; index: number } }>}
   */
  let moves = [];

  /**
   * @param {string | number | null} id
   * @param {string} topName
   * @param {typeof model} from
   */
  function nameOf(id, topName, from) {
    return id === null ? topName : String(from.getNode(id)?.text ?? "");
  }

  /** @param {string | number | null} id */
  function childIdsOf(id) {
    return model.childrenOf(id).map((node) => node.id);
  }

  /** @param {string | number} id */
  function placeOf(id) {
    const parentId = model.parentIdOf(id);
    return { parentId, index: childIdsOf(parentId).indexOf(id) };
  }

  /**
   * Why a node can't go into a branch, or `null` when it can.
   * @param {string | number} id
   * @param {string | number | null} parentId
   */
  function whyNot(id, parentId) {
    const node = model.getNode(id);
    const parent = parentId === null ? null : model.getNode(parentId);
    const params = {
      name: nameOf(id, treeName, model),
      parent: nameOf(parentId, treeName, model),
    };
    if (!node || (parentId !== null && !parent)) {
      return text("moveRefused", params);
    }
    if (node.disabled) return text("moveDisabled", { name: params.name });
    if (parentId === id) return text("moveIntoItself", params);
    for (let up = parentId; up !== null; up = model.parentIdOf(up)) {
      if (up === id) return text("moveInsideItself", params);
    }
    if (parent?.disabled) return text("moveDisabled", { name: params.parent });
    const name = node.editText ?? node.text;
    const isTaken = model
      .childrenOf(parentId)
      .some((item) => item.id !== id && item.text === name);
    if (isTaken && model.parentIdOf(id) !== parentId) {
      return text("moveNameTaken", params);
    }
    const answer = canMove?.(node, parent) ?? true;
    if (answer === false) return text("moveRefused", params);
    return answer === true ? null : answer;
  }

  /**
   * Every way of moving a node ends here.
   * @param {string | number} id
   * @param {string | number | null} parentId
   * @param {number | null} [index] The child it goes before, or `null` for
   *   the place its name has, and with `ordered` the end
   * @returns {Promise<boolean>} Whether it moved
   */
  export async function move(id, parentId, index = null) {
    const node = model.getNode(id);
    if (!node) return false;
    const reason = whyNot(id, parentId);
    if (reason !== null) {
      announcer.announce(reason);
      model.refuse({ id, parentId, reason });
      return false;
    }
    const from = placeOf(id);
    const siblings = model.childrenOf(parentId).filter((item) => item !== node);
    const stays = from.parentId === parentId;
    let to = index ?? siblings.length;
    if (index === null && !ordered) {
      if (stays) return false;
      to = indexByName(siblings, node);
    } else if (index !== null && stays && from.index < index) {
      // The node leaves a gap above the place it goes to.
      to -= 1;
    }
    to = Math.min(Math.max(to, 0), siblings.length);
    if (stays && from.index === to) return false;
    if (cutId === id) cutId = null;
    const movedId = await send(id, { parentId, index: to }, from, false);
    if (movedId === null) return false;
    moves = [...moves, { id: movedId, from }];
    return true;
  }

  /** Puts the node that moved last back where it was. */
  export async function undo() {
    const last = moves[moves.length - 1];
    if (!last) return false;
    moves = moves.slice(0, -1);
    const { id, from } = last;
    if (!model.getNode(id)) return false;
    if (from.parentId !== null && !model.getNode(from.parentId)) return false;
    const undone = await send(id, from, placeOf(id), true);
    if (undone === null) moves = [...moves, last];
    return undone !== null;
  }

  /**
   * @param {string | number} oldId
   * @param {{ parentId: string | number | null; index: number }} to
   * @param {{ parentId: string | number | null; index: number }} from
   * @param {boolean} isUndo
   * @returns {Promise<string | number | null>} The id of the node in its new
   *   place, or `null` when it didn't move
   */
  async function send(oldId, to, from, isUndo) {
    const others = childIdsOf(to.parentId);
    const saved = model.send({ id: oldId, ...to, from, undo: isUndo });
    if (saved && !(await saved)) return null;
    // Not when the reader went somewhere else while it was saved.
    const takesFocus = !saved || model.holdsFocus();
    await tick();
    const id = model.currentId(oldId, to.parentId, others);
    const now = model.getNode(id) ? placeOf(id) : from;
    if (now.parentId !== to.parentId) return null;
    if (now.parentId === from.parentId && now.index === from.index) {
      return null;
    }
    announcer.announce(
      text(isUndo ? "moveUndone" : "moved", {
        name: nameOf(id, treeName, model),
        parent: nameOf(to.parentId, treeName, model),
      }),
    );
    model.show(id, takesFocus);
    return id;
  }

  /** @type {string | number | null} */
  let dialogId = null;
  // Most trees never open it, so the first open mounts it.
  let dialogOpened = false;

  /**
   * Opens the dialog that asks for a branch.
   * @param {string | number} id
   */
  export function openDialog(id) {
    const node = model.getNode(id);
    if (!node || node.disabled) return;
    lazyTreeViewMoveDialog.load();
    dialogOpened = true;
    dialogId = id;
  }

  /** @param {string | number} id */
  export function cut(id) {
    const node = model.getNode(id);
    if (!node || node.disabled) return;
    cutId = id;
    announcer.announce(
      text("cutMessage", { name: nameOf(id, treeName, model) }),
    );
  }

  /**
   * Moves the node that was cut into a branch, or next to a leaf.
   * @param {string | number | null} id
   * @returns {Promise<boolean>}
   */
  export function paste(id) {
    if (cutId === null) return Promise.resolve(false);
    const node = id === null ? null : model.getNode(id);
    if (!node || isBranch(node)) return move(cutId, id);
    const { parentId, index } = placeOf(node.id);
    return move(cutId, parentId, ordered ? index + 1 : null);
  }

  /**
   * @param {KeyboardEvent} event
   * @param {string | number} id The row with the focus
   * @returns {boolean} Whether it took the key
   */
  export function handleKey(event, id) {
    if (event.target instanceof HTMLInputElement) return false;
    const { key, shiftKey, altKey } = event;
    const command = (event.metaKey || event.ctrlKey) && !altKey && !shiftKey;
    const letter = command ? key.toLowerCase() : "";
    if (letter === "x") {
      cut(id);
    } else if (letter === "v" && cutId !== null) {
      paste(id);
    } else if (letter === "z" && moves.length > 0) {
      undo();
    } else if (key === "Escape" && cutId !== null) {
      cutId = null;
      announcer.announce(text("moveCanceled", {}));
    } else if (
      ordered &&
      altKey &&
      (key === "ArrowUp" || key === "ArrowDown")
    ) {
      const { parentId, index } = placeOf(id);
      const next = key === "ArrowUp" ? index - 1 : index + 2;
      if (next >= 0) move(id, parentId, next);
    } else {
      return false;
    }
    event.preventDefault();
    // Escape would also close a dialog around the tree.
    event.stopPropagation();
    return true;
  }

  /** @type {string | number | null} */
  let dragId = null;
  /** @type {import("../utils/tree-move.js").TreeDrop | null} */
  let drop = null;
  /** @type {string | null} */
  let reason = null;
  /** @type {null | { top: number; left: number; width: number }} */
  let line = null;
  let point = { x: 0, y: 0 };
  /** @type {null | HTMLElement} */
  let labelRef = null;
  /** @type {string | number | null} */
  let overId = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let openTimer;
  /**
   * The branches that the drag opened.
   * @type {Array<string | number>}
   */
  let openedIds = [];

  /** @type {import("../utils/press-drag.js").PressDragOptions<string | number>} */
  const dragOptions = {
    onPress({ target }) {
      if (!(target instanceof Element)) return null;
      if (target.closest("button, input, .bx--tree-parent-node__toggle")) {
        return null;
      }
      const row = target.closest(`[${TREE_ROW_ID_ATTR}]`);
      const id = row ? model.idOf(row) : undefined;
      return id === undefined || model.getNode(id)?.disabled ? null : id;
    },
    onStart(id) {
      dragId = id;
      openedIds = [];
    },
    onMove: aim,
    onEnd(dropped, id) {
      const to = dropped ? drop : null;
      const refused = to !== null && reason !== null;
      dragId = null;
      drop = null;
      line = null;
      hover(null);
      const target = to && !refused ? to.parentId : model.parentIdOf(id);
      closeOpened(target);
      if (!dropped) announcer.announce(text("moveCanceled", {}));
      else if (to) move(id, to.parentId, to.index);
    },
  };

  const layoutDirection = getLayoutDirection();

  function isRtl() {
    return resolveLayoutDirection($layoutDirection, tree) === "rtl";
  }

  /** @param {string | number | null} id */
  function closeOpened(id) {
    const kept = new Set();
    for (let up = id; up !== null; up = model.parentIdOf(up)) kept.add(up);
    for (const opened of openedIds) {
      if (!kept.has(opened)) model.setOpen(opened, false);
    }
    openedIds = [];
  }

  /**
   * Opens a closed branch that the pointer rests on.
   * @param {string | number | null} id
   */
  function hover(id) {
    if (id === overId) return;
    overId = id;
    clearTimeout(openTimer);
    if (id === null) return;
    openTimer = setTimeout(() => {
      if (model.isOpen(id)) return;
      openedIds = [...openedIds, id];
      model.setOpen(id, true);
    }, OPEN_DELAY_MS);
  }

  /**
   * @param {{ x: number; y: number }} at
   * @param {string | number} id
   */
  function aim(at, id) {
    point = at;
    const target = findDrop(at);
    drop = target?.drop ?? null;
    reason = drop && whyNot(id, drop.parentId);
    line = target && reason === null ? target.line : null;
    const over = target?.id == null ? null : model.getNode(target.id);
    hover(over && isBranch(over) && reason === null ? over.id : null);
  }

  /**
   * @param {{ x: number; y: number }} at
   * @returns {{ id: string | number | null; drop: import("../utils/tree-move.js").TreeDrop; line: typeof line } | null}
   *   `id` is the row's, and `line` where to draw the drop's
   */
  function findDrop({ x, y }) {
    if (!tree) return null;
    const row = document
      .elementFromPoint(x, y)
      ?.closest(`[${TREE_ROW_ID_ATTR}]`);
    if (!row || !tree.contains(row)) return findDropBelow(x, y);
    const id = model.idOf(row);
    const node = id === undefined ? undefined : model.getNode(id);
    if (id === undefined || !node) return null;

    const rtl = isRtl();
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    // A branch's own element holds its children too.
    const box = (
      row.querySelector(":scope > .bx--tree-node__label") ?? row
    ).getBoundingClientRect();
    const start = rtl ? box.right - x : x - box.left;
    const drop = dropOnRow(
      {
        id,
        branch: isBranch(node),
        open: model.isOpen(id),
        depth: Number(row.getAttribute("aria-level")) - 1,
      },
      { parentIdOf: model.parentIdOf, childIdsOf },
      {
        at: (y - box.top) / box.height,
        // A row's caret starts 1rem in, and 1rem further for each level.
        depth: Math.floor(start / rem) - 1,
      },
      ordered,
    );
    if (!drop.line) return { id, drop, line: null };
    const indent = (drop.line.depth + 1) * rem;
    return {
      id,
      drop,
      line: {
        top: (drop.line.after ? box.bottom : box.top) - 1,
        left: rtl ? box.left : box.left + indent,
        width: box.width - indent,
      },
    };
  }

  /**
   * Below the last row is the end of the top level.
   * @param {number} x
   * @param {number} y
   * @returns {ReturnType<typeof findDrop>}
   */
  function findDropBelow(x, y) {
    const rows = tree?.querySelectorAll(
      `[${TREE_ROW_ID_ATTR}] > .bx--tree-node__label`,
    );
    const last = rows?.[rows.length - 1]?.getBoundingClientRect();
    if (!last || x < last.left || x > last.right) return null;
    if (y < last.bottom || y > last.bottom + last.height) return null;
    const index = ordered ? model.childrenOf(rootId).length : null;
    return {
      id: null,
      drop: { parentId: rootId, index, line: null },
      line: null,
    };
  }

  /**
   * Marks a row from outside, so that a drag doesn't update every row.
   * @param {string} name
   * @param {string | number | null} id
   * @param {string} [value]
   */
  function markRow(name, id, value = "") {
    const marked = tree?.querySelector(`[${name}]`) ?? null;
    const row =
      id === null
        ? null
        : (tree?.querySelector(
            `${treeRowIdSelector(id)} > .bx--tree-node__label`,
          ) ?? null);
    if (marked !== row) marked?.removeAttribute(name);
    if (row && row.getAttribute(name) !== value) row.setAttribute(name, value);
  }

  /** @param {...unknown} _state What it reads, to run when it changes */
  function markRows(..._state) {
    tree?.classList.toggle("bx--tree--dragging", dragId !== null);
    markRow("data-tree-dragged", dragId);
    markRow(
      "data-tree-drop",
      drop && !drop.line && reason === null ? drop.parentId : null,
    );
    markRow("data-tree-cut", cutId, text("cut", {}));
  }

  $: if (tree) markRows(dragId, drop, reason, cutId, text);

  /** @type {{ destroy: () => void } | null} */
  let drag = null;
  /** @type {MutationObserver | null} */
  let observer = null;
  /** @type {HTMLElement | null} */
  let connectedTree = null;

  function disconnect() {
    drag?.destroy();
    observer?.disconnect();
    connectedTree = null;
  }

  /** @param {HTMLElement | null} node */
  function connect(node) {
    if (node === connectedTree) return;
    disconnect();
    connectedTree = node;
    if (!node) return;
    drag = pressDrag(node, dragOptions);
    // Rows come and go as a branch opens and as a virtual tree scrolls.
    observer = new MutationObserver(() => {
      if (cutId !== null || dragId !== null) markRows();
    });
    observer.observe(node, { childList: true, subtree: true });
  }

  $: connect(tree);

  onMount(() => {
    const leave = announcer.connect();
    return () => {
      disconnect();
      clearTimeout(openTimer);
      leave();
    };
  });

  /**
   * @param {{ x: number; y: number }} at
   * @param {HTMLElement | null} label
   */
  function placeLabel({ x, y }, label) {
    const width = label?.offsetWidth ?? 0;
    const height = label?.offsetHeight ?? 0;
    const left = isRtl()
      ? Math.max(x - LABEL_GAP - width, 0)
      : Math.min(x + LABEL_GAP, window.innerWidth - width);
    const isLow = y + LABEL_GAP + height > window.innerHeight;
    return { left, top: isLow ? y - LABEL_GAP - height : y + LABEL_GAP };
  }

  // eslint-disable-next-line svelte/no-hidden-reactive-inputs -- both are read again as the pointer moves
  $: labelPlace = dragId === null ? null : placeLabel(point, labelRef);
</script>

{#if dragId !== null && labelPlace}
  <Portal target={tree?.closest("dialog") ?? null}>
    {#if line}
      <div
        class:bx--tree-move__line={true}
        style:top="{line.top}px"
        style:left="{line.left}px"
        style:width="{line.width}px"
      ></div>
    {/if}
    <div
      bind:this={labelRef}
      class:bx--tree-move__label={true}
      class:bx--tree-move__label--refused={reason !== null}
      style:top="{labelPlace.top}px"
      style:left="{labelPlace.left}px"
      aria-hidden="true"
    >
      <strong>{nameOf(dragId, treeName, model)}</strong>
      <span
        >{reason ??
          (drop
            ? text("moveTo", { parent: nameOf(drop.parentId, treeName, model) })
            : text("moveCancel", {}))}</span
      >
    </div>
  </Portal>
{/if}

{#if dialogOpened && $lazyTreeViewMoveDialog}
  <svelte:component
    this={$lazyTreeViewMoveDialog}
    id={dialogId}
    {model}
    {rootId}
    {whyNot}
    {text}
    {treeName}
    on:close={() => {
      dialogId = null;
    }}
    on:move={async ({ detail: { id, parentId } }) => {
      dialogId = null;
      // The dialog gives the focus back first.
      await tick();
      move(id, parentId);
    }}
  />
{/if}
