<script>
  /**
   * Moves the rows of a `DataTable`, by dragging and from a menu. It loads
   * once a table is `reorderable`, and serves every row's handle.
   * @event {{ ids: any[]; index: number; rows: any[] }} move
   * @event {null} clearSort
   */

  /** @typedef {{ id: any }} Row */

  /** @type {HTMLTableSectionElement | null} */
  export let tbody = null;

  /** @type {ReadonlyArray<Row>} */
  export let rows = [];

  /**
   * The rows that a row can change places with, in order.
   * @type {(id: any) => ReadonlyArray<Row>}
   */
  export let peersOf;

  /**
   * The ids of the rows that aren't filtered out, in order.
   * @type {ReadonlyArray<any>}
   */
  export let displayedIds = [];

  /** @type {ReadonlyArray<any>} */
  export let selectedIds = [];

  /** Set to `true` while a sort decides the order. */
  export let sorted = false;

  /**
   * What a virtualized table renders, to scroll to a row that isn't there.
   * @type {{ rows: ReadonlyArray<Row>; itemHeight: number } | null}
   */
  export let virtual = null;

  /** @type {(row: any) => string} */
  export let nameOf;

  /** @type {(id: any, params: { name?: string; count?: number; position?: number; total?: number }) => string} */
  export let text;

  /**
   * The row that is dragged.
   * @bindable readonly
   * @type {any}
   */
  export let draggedId = undefined;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import Portal from "../Portal/Portal.svelte";
  import { shouldReduceMotion } from "../motion/reduced-motion.js";
  import { duration, easingCss } from "../motion/tokens.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { getScrollableAncestors } from "../utils/get-scrollable-ancestors.js";
  import { pressDrag } from "../utils/press-drag.js";
  import { lazyDataTableReorderDialog } from "./lazy-data-table-reorder.js";
  import { reorderRows } from "./reorder-rows.js";

  const HANDLE = ".bx--table-reorder__button";
  const ACTIVE_HANDLE = `${HANDLE}:not([aria-disabled="true"])`;
  const DRAGGED = "data-row-dragged";

  const dispatch = createEventDispatcher();
  const announcer = createAnnouncerChannel(() => tbody);

  /** @typedef {import("./reorder-rows.js").RowMove<Row>} Move */

  /**
   * Rows of this table, not of one inside an expanded row.
   * @returns {HTMLTableRowElement[]}
   */
  function shownRows() {
    return [...(tbody?.rows ?? [])].filter(
      (tr) => tr.dataset.row !== undefined && !tr.hidden,
    );
  }

  /** @param {any} id */
  function trOf(id) {
    return shownRows().find((tr) => tr.dataset.row === String(id));
  }

  /**
   * A selected row takes the rest of the selection along.
   * @param {any} id
   */
  function idsWith(id) {
    if (!selectedIds.includes(id)) return [id];
    const selected = new Set(selectedIds);
    return peersOf(id)
      .map((row) => row.id)
      .filter((rowId) => selected.has(rowId));
  }

  /** @param {ReadonlyArray<any>} ids */
  function nameAll(ids) {
    if (ids.length > 1) return text("reorderRows", { count: ids.length });
    const row = rows.find((row) => row.id === ids[0]);
    return row ? nameOf(row) : "";
  }

  /**
   * A move that the page hasn't put in `rows` yet.
   * @type {{ move: Move; focusId?: any; tops: Map<string | undefined, number> | null; rowIndex: number } | null}
   */
  let pending = null;

  /**
   * @param {Move | null} move
   * @param {any} [focusId] The row whose handle takes the focus
   */
  async function commit(move, focusId) {
    if (!move) return;
    const sent = {
      move,
      focusId,
      /** @type {Map<string | undefined, number> | null} */
      tops: new Map(
        shownRows().map((tr) => [
          tr.dataset.row,
          tr.getBoundingClientRect().top,
        ]),
      ),
      rowIndex: shownRows().findIndex(
        (tr) => tr.dataset.row === String(focusId),
      ),
    };
    pending = sent;
    dispatch("move", { ids: move.ids, index: move.index, rows: move.rows });
    await tick();
    // The rows may be somewhere else by the time a slow save is done.
    sent.tops = null;
  }

  /** @param {ReadonlyArray<Row>} rows */
  async function land(rows) {
    if (!pending) return;
    const { move, focusId, tops, rowIndex } = pending;
    if (
      rows.length !== move.rows.length ||
      rows.some((row, index) => row.id !== move.rows[index].id)
    ) {
      return;
    }
    pending = null;
    announcer.announce(
      text("rowMoved", {
        name: nameAll(move.ids),
        position: move.position + 1,
        total: peersOf(move.ids[0]).length,
      }),
    );
    const { activeElement } = document;
    // Not when the reader went somewhere else while it was saved.
    const takesFocus =
      focusId !== undefined &&
      (activeElement === document.body || tbody?.contains(activeElement));
    await tick();
    if (takesFocus) await show(focusId, rowIndex);
    if (tops && !shouldReduceMotion()) slide(tops);
  }

  $: land(rows);

  /** @param {Map<string | undefined, number>} tops */
  function slide(tops) {
    for (const tr of shownRows()) {
      const { top, bottom } = tr.getBoundingClientRect();
      const by = (tops.get(tr.dataset.row) ?? top) - top;
      if (by === 0 || bottom < 0 || top > window.innerHeight) continue;
      tr.animate?.(
        [{ transform: `translateY(${by}px)` }, { transform: "none" }],
        {
          duration: duration.fast02,
          easing: easingCss.standard.productive,
        },
      );
    }
  }

  /** Scroll areas of the table, the nearest first. */
  function scrollers() {
    const container = tbody?.closest(".bx--data-table-container");
    if (!tbody || !container) return [];
    return /** @type {HTMLElement[]} */ (
      getScrollableAncestors(tbody).filter((el) => container.contains(el))
    );
  }

  /** The bottom of the header, which can stick over the rows. */
  function headBottom() {
    const head = tbody?.closest("table")?.tHead;
    if (head?.matches(".bx--table-head--below")) {
      return head.getBoundingClientRect().bottom;
    }
    const cells = head?.querySelectorAll(":scope > tr:last-child > th");
    return cells?.[cells.length - 1]?.getBoundingClientRect().bottom ?? 0;
  }

  /**
   * Gives the focus back to a row's handle, and scrolls to the row.
   * @param {any} id
   * @param {number} rowIndex Where it was, in case it's on another page now
   */
  async function show(id, rowIndex) {
    const scroller = scrollers().find(
      (el) => el.scrollHeight > el.clientHeight,
    );
    const index = virtual?.rows.findIndex((row) => row.id === id) ?? -1;
    if (virtual && scroller && index !== -1) {
      const height = virtual.itemHeight;
      const head = tbody?.closest("table")?.tHead?.offsetHeight ?? 0;
      const top = index * height;
      const last = top + height + head - scroller.clientHeight;
      if (top < scroller.scrollTop) scroller.scrollTop = top;
      else if (last > scroller.scrollTop) scroller.scrollTop = last;
      // The table renders the rows there now, not in the next frame.
      scroller.dispatchEvent(new Event("scroll"));
      await tick();
    }
    const tr = trOf(id) ?? shownRows()[rowIndex];
    if (!tr) return;
    tr.scrollIntoView?.({ block: "nearest" });
    const hidden = headBottom() - tr.getBoundingClientRect().top;
    if (hidden > 0) {
      (scroller ?? document.scrollingElement)?.scrollBy?.(0, -hidden);
    }
    /** @type {HTMLElement | null} */ (tr.querySelector(HANDLE))?.focus({
      preventScroll: true,
    });
  }

  /** @type {HTMLElement | null} */
  let anchor = null;
  let open = false;
  /** @type {any} */
  let menuId;
  // Most tables never open it, so the first open mounts it.
  let dialogOpened = false;
  let dialogOpen = false;

  $: anchor?.setAttribute("aria-expanded", String(open));

  /** @param {Element} element */
  function rowIdAt(element) {
    const key = element.closest("tr")?.dataset.row;
    return rows.find((row) => String(row.id) === key)?.id;
  }

  /** @param {MouseEvent} event */
  function handleClick({ target }) {
    const handle =
      target instanceof Element ? target.closest(ACTIVE_HANDLE) : null;
    if (!(handle instanceof HTMLElement)) return;
    if (handle.closest("tbody") !== tbody) return;
    if (open && anchor === handle) {
      open = false;
      return;
    }
    anchor?.setAttribute("aria-expanded", "false");
    menuId = rowIdAt(handle);
    anchor = handle;
    open = menuId !== undefined;
  }

  /**
   * The moves the menu offers, `null` for one that changes nothing.
   * @param {any} id
   * @param {ReadonlyArray<Row>} rows
   * @param {unknown[]} _changes
   */
  function findMoves(id, rows, _changes) {
    const peers = peersOf(id);
    const ids = idsWith(id);
    const isPeer = new Set(peers.map((row) => row.id));
    // The next row in view, past the ones a search leaves out.
    const near = displayedIds.filter((rowId) => isPeer.has(rowId));
    const above = near[near.indexOf(ids[0]) - 1];
    const below = near[near.lastIndexOf(ids[ids.length - 1]) + 1];
    /** @param {Parameters<typeof reorderRows>[3]} to */
    const to = (to) => reorderRows(rows, peers, ids, to);
    return {
      ids,
      name: nameAll(ids),
      position: peers.findIndex((row) => row.id === ids[0]) + 1,
      total: peers.length - ids.length + 1,
      up: above === undefined ? null : to({ id: above, after: false }),
      down: below === undefined ? null : to({ id: below, after: true }),
      top: to({ position: 0 }),
      bottom: to({ position: peers.length }),
    };
  }

  $: moves =
    menuId === undefined
      ? null
      : findMoves(menuId, rows, [
          peersOf,
          displayedIds,
          selectedIds,
          nameOf,
          text,
        ]);

  function openDialog() {
    lazyDataTableReorderDialog.load();
    dialogOpened = true;
    dialogOpen = true;
  }

  /** @type {{ top: number; left: number; width: number } | null} */
  let line = null;
  /** @type {Move | null} */
  let drop = null;
  /** @type {{ id: any; after: boolean } | null} */
  let over = null;

  /** @typedef {{ id: any; ids: any[]; peers: ReadonlyArray<Row>; idByKey: Map<string, any> }} Drag */

  /** @type {import("../utils/press-drag.js").PressDragOptions<Drag>} */
  const dragOptions = {
    touch: true,
    onPress({ target }) {
      const handle =
        target instanceof Element ? target.closest(ACTIVE_HANDLE) : null;
      if (sorted || !handle || handle.closest("tbody") !== tbody) return null;
      const id = rowIdAt(handle);
      if (id === undefined) return null;
      const peers = peersOf(id);
      return {
        id,
        ids: idsWith(id),
        peers,
        idByKey: new Map(peers.map((row) => [String(row.id), row.id])),
      };
    },
    onStart({ id }) {
      open = false;
      draggedId = id;
      tbody?.classList.add("bx--table-reorder--dragging");
    },
    onMove: aim,
    onEnd(dropped) {
      const move = dropped ? drop : null;
      draggedId = undefined;
      line = null;
      drop = null;
      over = null;
      tbody?.classList.remove("bx--table-reorder--dragging");
      for (const tr of tbody?.querySelectorAll(`[${DRAGGED}]`) ?? []) {
        tr.removeAttribute(DRAGGED);
      }
      if (dropped) commit(move);
      else announcer.announce(text("moveCanceled", {}));
    },
  };

  /**
   * @param {{ y: number }} point
   * @param {Drag} drag
   */
  function aim({ y }, { ids, peers, idByKey }) {
    const trs = shownRows().filter((tr) => idByKey.has(tr.dataset.row ?? ""));
    // The rows change as a virtual table scrolls.
    for (const tr of trs) {
      tr.toggleAttribute(
        DRAGGED,
        ids.includes(idByKey.get(tr.dataset.row ?? "")),
      );
    }
    if (trs.length === 0 || !tbody) {
      line = null;
      drop = null;
      over = null;
      return;
    }

    const table = tbody.getBoundingClientRect();
    let top = headBottom();
    let bottom = window.innerHeight;
    let left = table.left;
    let right = table.right;
    for (const el of scrollers()) {
      const box = el.getBoundingClientRect();
      top = Math.max(top, box.top);
      bottom = Math.min(bottom, box.bottom);
      left = Math.max(left, box.left);
      right = Math.min(right, box.right);
    }
    const at = Math.min(Math.max(y, top), bottom);

    // Halving reads ten boxes of 1,000 rows.
    let low = 0;
    let high = trs.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (trs[middle].getBoundingClientRect().bottom < at) low = middle + 1;
      else high = middle;
    }
    const tr = trs[low];
    const box = tr.getBoundingClientRect();
    const after = at > box.top + box.height / 2;
    const id = idByKey.get(tr.dataset.row ?? "");
    if (over === null || over.id !== id || over.after !== after) {
      over = { id, after };
      drop = reorderRows(rows, peers, ids, over);
    }
    // An expanded row has a second one below it.
    const next = tr.nextElementSibling;
    const below = next?.matches("[data-child-row]")
      ? next.getBoundingClientRect().bottom
      : 0;
    const edge = after ? Math.max(box.bottom, below) : box.top;
    line = drop && {
      top: Math.min(Math.max(edge, top), bottom) - 1,
      left,
      width: right - left,
    };
  }

  /** @type {(() => void) | null} */
  let disconnect = null;
  /** @type {HTMLTableSectionElement | null} */
  let connected = null;

  /** @param {HTMLTableSectionElement | null} body */
  function connect(body) {
    if (body === connected) return;
    disconnect?.();
    disconnect = null;
    connected = body;
    if (!body) return;
    const drag = pressDrag(body, dragOptions);
    body.addEventListener("click", handleClick);
    disconnect = () => {
      drag.destroy();
      body.removeEventListener("click", handleClick);
    };
  }

  // The table may render after this, once the part has loaded.
  $: connect(tbody);

  onMount(() => {
    const leave = announcer.connect();
    return () => {
      disconnect?.();
      leave();
    };
  });
</script>

{#if line}
  <Portal target={tbody?.closest("dialog") ?? null}>
    <div
      class:bx--table-reorder__line={true}
      style:top="{line.top}px"
      style:left="{line.left}px"
      style:width="{line.width}px"
    ></div>
  </Portal>
{/if}

<Menu
  {anchor}
  bind:open
  intrinsicWidth
  intrinsicAlign="start"
  labelText={text("moveHeading", { name: moves?.name })}
>
  {#if sorted}
    <MenuItem
      labelText={text("reorderClearSort", {})}
      on:click={() => dispatch("clearSort")}
    />
  {:else if moves}
    <MenuItem
      labelText={text("moveUp", {})}
      disabled={moves.up === null}
      on:click={() => commit(moves.up, menuId)}
    />
    <MenuItem
      labelText={text("moveDown", {})}
      disabled={moves.down === null}
      on:click={() => commit(moves.down, menuId)}
    />
    <MenuDivider />
    <MenuItem
      labelText={text("moveToTop", {})}
      disabled={moves.top === null}
      on:click={() => commit(moves.top, menuId)}
    />
    <MenuItem
      labelText={text("moveToBottom", {})}
      disabled={moves.bottom === null}
      on:click={() => commit(moves.bottom, menuId)}
    />
    <MenuItem
      labelText={text("moveToPosition", {})}
      disabled={moves.total === 1}
      on:click={openDialog}
    />
  {/if}
</Menu>

{#if dialogOpened && moves && $lazyDataTableReorderDialog}
  <svelte:component
    this={$lazyDataTableReorderDialog}
    bind:open={dialogOpen}
    name={moves.name}
    current={moves.position}
    total={moves.total}
    {text}
    on:move={async ({ detail }) => {
      const { ids } = moves;
      dialogOpen = false;
      // The dialog gives the focus back first.
      await tick();
      commit(
        reorderRows(rows, peersOf(menuId), ids, { position: detail - 1 }),
        menuId,
      );
    }}
  />
{/if}
