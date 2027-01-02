<script>
  /**
   * Moves the tabs of a `Tabs`, by dragging, with keys and from a menu. It
   * loads once the tabs are `reorderable`.
   * @event {{ id: string; index: number; ids: string[] }} move
   */

  /** @typedef {{ id: string; disabled: boolean; pinned: boolean }} MovableTab */

  /** @type {HTMLUListElement | null} */
  export let list = null;

  /** @type {ReadonlyArray<MovableTab>} */
  export let tabs = [];

  /** @type {(id: string) => string} */
  export let nameOf;

  /** @type {(id: "moveHeading" | "moveLeft" | "moveRight" | "moveToStart" | "moveToEnd" | "tabMoved" | "moveCanceled", params: { name?: string; position?: number; total?: number }) => string} */
  export let text;

  /**
   * Scrolls the list to a tab.
   * @type {(tab: HTMLElement) => void}
   */
  export let reveal;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import { reorderRows } from "../DataTable/reorder-rows.js";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import Portal from "../Portal/Portal.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { pressDrag } from "../utils/press-drag.js";

  const ITEM = ".bx--tabs__nav-item";
  const DRAGGED = "data-tab-dragged";
  const LONG_PRESS_MS = 350;
  /** How far a finger may slip before its long press is a drag, in px. */
  const SLIP = 10;
  /** The space between the pointer and the name that follows it, in px. */
  const LABEL_GAP = 12;

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();
  const announcer = createAnnouncerChannel(() => list);

  /** @typedef {import("../DataTable/reorder-rows.js").RowMove<MovableTab>} Move */

  function isRtl() {
    return resolveLayoutDirection($layoutDirection, list) === "rtl";
  }

  /** @param {string} id */
  function elementOf(id) {
    return list?.ownerDocument.getElementById(id) ?? null;
  }

  /**
   * The tab that `target` is part of, unless it's disabled.
   * @param {EventTarget | null} target
   */
  function tabAt(target) {
    const item = target instanceof Element ? target.closest(ITEM) : null;
    const id = item?.querySelector("[role='tab']")?.id;
    return tabs.find((tab) => tab.id === id && !tab.disabled);
  }

  /**
   * Pinned tabs stay together, and so do the others.
   * @param {ReadonlyArray<MovableTab>} tabs
   * @param {string} id
   */
  function peersOf(tabs, id) {
    const pinned = tabs.find((tab) => tab.id === id)?.pinned;
    return tabs.filter((tab) => tab.pinned === pinned);
  }

  /**
   * The moves of the menu and the keys, `null` for one that changes nothing.
   * @param {ReadonlyArray<MovableTab>} tabs
   * @param {string} id
   * @param {boolean} rtl
   */
  function findMoves(tabs, id, rtl) {
    const peers = peersOf(tabs, id);
    const at = peers.findIndex((tab) => tab.id === id);
    /** @param {number} position */
    const to = (position) => reorderRows(tabs, peers, [id], { position });
    const [left, right] = rtl ? [at + 1, at - 1] : [at - 1, at + 1];
    return {
      left: to(left),
      right: to(right),
      start: to(0),
      end: to(peers.length),
    };
  }

  /**
   * A move that the page hasn't put in its tabs yet.
   * @type {{ id: string; ids: string[]; focusId: string | undefined } | null}
   */
  let pending = null;

  /**
   * @param {Move | null} move
   * @param {string} [focusId] The tab that takes the focus
   */
  function commit(move, focusId) {
    if (!move) return;
    const { activeElement } = document;
    const [id] = move.ids;
    const ids = move.rows.map((tab) => tab.id);
    pending = {
      id,
      ids,
      // A tab loses the focus when it moves in the page.
      focusId:
        focusId ??
        (list?.contains(activeElement) ? activeElement?.id : undefined),
    };
    dispatch("move", { id, index: move.index, ids });
  }

  /** @param {ReadonlyArray<MovableTab>} tabs */
  async function land(tabs) {
    if (!pending) return;
    const { id, ids, focusId } = pending;
    if (
      tabs.length !== ids.length ||
      tabs.some((tab, index) => tab.id !== ids[index])
    ) {
      return;
    }
    pending = null;
    announcer.announce(
      text("tabMoved", {
        name: nameOf(id),
        position: ids.indexOf(id) + 1,
        total: ids.length,
      }),
    );
    await tick();
    const { activeElement } = document;
    // Not when the reader went somewhere else while it was saved.
    if (activeElement === document.body || list?.contains(activeElement)) {
      const focused = focusId === undefined ? null : elementOf(focusId);
      focused?.focus({ preventScroll: true });
    }
    const moved = elementOf(id);
    if (moved) reveal(moved);
  }

  $: land(tabs);

  /** @type {HTMLElement | null} */
  let anchor = null;
  let open = false;
  /** @type {string | undefined} */
  let menuId;
  let isMenuRtl = false;

  $: moves = menuId === undefined ? null : findMoves(tabs, menuId, isMenuRtl);
  $: if (open && !tabs.some((tab) => tab.id === menuId)) open = false;

  /** @param {string} id */
  function openMenu(id) {
    menuId = id;
    isMenuRtl = isRtl();
    anchor = elementOf(id);
    open = true;
  }

  /** @param {string} id */
  function isLink(id) {
    const href = elementOf(id)?.getAttribute("href");
    return Boolean(href) && href !== "#";
  }

  /** @param {MouseEvent} event */
  function handleContextmenu(event) {
    // Android asks for a menu in the middle of a long press.
    if (dragged) {
      event.preventDefault();
      return;
    }
    const tab = tabAt(event.target);
    // The browser's own menu opens a link in a new tab.
    if (!tab || event.defaultPrevented || isLink(tab.id)) return;
    event.preventDefault();
    openMenu(tab.id);
  }

  /** @type {Record<string, "left" | "right" | "start" | "end">} */
  const MOVE_OF_KEY = {
    ArrowLeft: "left",
    ArrowRight: "right",
    Home: "start",
    End: "end",
  };

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    const { key, shiftKey, altKey, ctrlKey, metaKey, target } = event;
    const tab = tabAt(target);
    if (!tab || !shiftKey || altKey || dragged) return;
    if (key === "F10" && !ctrlKey && !metaKey && !isLink(tab.id)) {
      event.preventDefault();
      openMenu(tab.id);
      return;
    }
    const to = MOVE_OF_KEY[key];
    if (!to || ctrlKey === metaKey) return;
    event.preventDefault();
    commit(findMoves(tabs, tab.id, isRtl())[to]);
  }

  /**
   * @typedef {object} Drag
   * @property {string} id
   * @property {number} x
   * @property {number} y
   * @property {boolean} touch
   * @property {Element | null} focused What had the focus before the press
   */

  /** @type {Drag | null} */
  let dragged = null;
  let point = { x: 0, y: 0 };
  let moved = false;
  /** @type {Move | null} */
  let drop = null;
  /** @type {{ top: number; left: number; height: number } | null} */
  let line = null;
  /** @type {HTMLElement | null} */
  let labelRef = null;

  /** @type {import("../utils/press-drag.js").PressDragOptions<Drag>} */
  const dragOptions = {
    longPress: LONG_PRESS_MS,
    sideways: "only",
    onPress({ target, clientX, clientY, pointerType }) {
      if (target instanceof Element && target.closest("button")) return null;
      const tab = tabAt(target);
      if (!tab) return null;
      return {
        id: tab.id,
        x: clientX,
        y: clientY,
        touch: pointerType === "touch",
        focused: document.activeElement,
      };
    },
    onStart(drag) {
      open = false;
      dragged = drag;
      moved = !drag.touch;
      point = drag;
      list?.setAttribute(DRAGGED, "");
      elementOf(drag.id)?.closest(ITEM)?.setAttribute(DRAGGED, "");
      keepFocus(drag.focused);
    },
    onMove(at, drag) {
      moved ||= Math.hypot(at.x - drag.x, at.y - drag.y) > SLIP;
      if (moved) aim(at, drag.id);
    },
    onEnd(dropped, { id }) {
      const move = drop;
      dragged = null;
      drop = null;
      line = null;
      list?.removeAttribute(DRAGGED);
      list?.querySelector(`[${DRAGGED}]`)?.removeAttribute(DRAGGED);
      if (!dropped) announcer.announce(text("moveCanceled", {}));
      else if (moved) commit(move);
      else if (!isLink(id)) openMenu(id);
    },
  };

  /**
   * The press that became a drag gave the focus to the tab.
   * @param {Element | null} focused
   */
  function keepFocus(focused) {
    const { activeElement } = document;
    if (activeElement === focused || !list?.contains(activeElement)) return;
    if (focused instanceof HTMLElement && focused !== document.body) {
      focused.focus({ preventScroll: true });
    } else if (activeElement instanceof HTMLElement) {
      activeElement.blur();
    }
  }

  /**
   * @param {{ x: number; y: number }} at
   * @param {string} id
   */
  function aim(at, id) {
    point = at;
    if (!list) return;
    const peers = peersOf(tabs, id);
    const row = list.getBoundingClientRect();
    const x = Math.min(Math.max(at.x, row.left), row.right);
    const rtl = isRtl();
    /** @type {{ id: string; after: boolean; edge: number } | null} */
    let over = null;
    for (const tab of peers) {
      const box = elementOf(tab.id)?.closest(ITEM)?.getBoundingClientRect();
      if (!box) continue;
      const isPast = rtl ? x < box.right : x >= box.left;
      if (over && !isPast) break;
      const middle = box.left + box.width / 2;
      const after = rtl ? x < middle : x > middle;
      over = {
        id: tab.id,
        after,
        edge: after === rtl ? box.left : box.right,
      };
    }
    drop = over && reorderRows(tabs, peers, [id], over);
    line = over &&
      drop && {
        top: row.top,
        left: Math.min(Math.max(over.edge - 1, row.left), row.right - 2),
        height: row.height,
      };
  }

  /**
   * @param {{ x: number; y: number }} at
   * @param {HTMLElement | null} label
   */
  function placeLabel({ x, y }, label) {
    const width = label?.offsetWidth ?? 0;
    const left = isRtl()
      ? Math.max(x - LABEL_GAP - width, 0)
      : Math.min(x + LABEL_GAP, window.innerWidth - width);
    return { left, top: y + LABEL_GAP };
  }

  // eslint-disable-next-line svelte/no-hidden-reactive-inputs -- both are read again as the pointer moves
  $: labelPlace = dragged && placeLabel(point, labelRef);

  /** @type {(() => void) | null} */
  let disconnect = null;
  /** @type {HTMLUListElement | null} */
  let connected = null;

  /** @param {HTMLUListElement | null} node */
  function connect(node) {
    if (node === connected) return;
    disconnect?.();
    disconnect = null;
    connected = node;
    if (!node) return;
    const drag = pressDrag(node, dragOptions);
    node.addEventListener("keydown", handleKeydown);
    node.addEventListener("contextmenu", handleContextmenu);
    disconnect = () => {
      drag.destroy();
      node.removeEventListener("keydown", handleKeydown);
      node.removeEventListener("contextmenu", handleContextmenu);
    };
  }

  $: connect(list);

  onMount(() => {
    const leave = announcer.connect();
    return () => {
      disconnect?.();
      leave();
    };
  });
</script>

{#if dragged && labelPlace}
  <Portal target={list?.closest("dialog") ?? null}>
    {#if line}
      <div
        class:bx--tabs-reorder__line={true}
        style:top="{line.top}px"
        style:left="{line.left}px"
        style:height="{line.height}px"
      ></div>
    {/if}
    <div
      bind:this={labelRef}
      class:bx--tabs-reorder__label={true}
      style:top="{labelPlace.top}px"
      style:left="{labelPlace.left}px"
      aria-hidden="true"
    >
      {nameOf(dragged.id)}
    </div>
  </Portal>
{/if}

<Menu
  {anchor}
  bind:open
  intrinsicWidth
  intrinsicAlign="start"
  labelText={text("moveHeading", {
    name: menuId === undefined ? "" : nameOf(menuId),
  })}
>
  <MenuItem
    labelText={text("moveLeft", {})}
    shortcut="mod+shift+left"
    disabled={!moves?.left}
    on:click={() => commit(moves?.left ?? null, menuId)}
  />
  <MenuItem
    labelText={text("moveRight", {})}
    shortcut="mod+shift+right"
    disabled={!moves?.right}
    on:click={() => commit(moves?.right ?? null, menuId)}
  />
  <MenuDivider />
  <MenuItem
    labelText={text("moveToStart", {})}
    shortcut="mod+shift+home"
    disabled={!moves?.start}
    on:click={() => commit(moves?.start ?? null, menuId)}
  />
  <MenuItem
    labelText={text("moveToEnd", {})}
    shortcut="mod+shift+end"
    disabled={!moves?.end}
    on:click={() => commit(moves?.end ?? null, menuId)}
  />
</Menu>
