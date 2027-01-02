<script>
  /**
   * @template {BoardItem} [Item=BoardItem]
   */

  /**
   * @typedef {object} BoardItem
   * @property {string | number} id
   * @property {string | number} column - The id of the column the card is in.
   */

  /**
   * @typedef {object} BoardColumn
   * @property {string | number} id
   * @property {string} title
   * @property {number} [limit] - The most cards the column takes.
   */

  /**
   * Cards in columns. The reader moves a card by dragging it, or with the menu of its handle.
   * @restProps {div}
   * @slot {{ item: Item }} - The content of a card.
   * @slot {{ column: BoardColumn }} columnEnd - Content below the cards of a column, such as a button that adds one.
   */

  /**
   * @event move - Dispatched when the reader moves a card. The board doesn't change `items`: set them to the ones in the event.
   * @type {object}
   * @property {Item["id"]} id
   * @property {Item["column"]} from
   * @property {Item["column"]} to
   * @property {number} index - The new place in the column.
   * @property {Item[]} items - The items after the move, from those at the moment of the move.
   * @property {(promise: Promise<unknown>) => void} waitUntil - Shows the card in its new place while the promise is pending, and puts it back when it rejects. Set `items` before the promise resolves. Call it before the handler returns.
   */

  /** Specify the name of the board for screen readers */
  export let labelText = "";

  /**
   * The columns, in order. A column with a `limit` takes no more cards than
   * that.
   * @type {ReadonlyArray<BoardColumn>}
   */
  export let columns = [];

  /**
   * The cards. Those of a column show in the order they have here.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /**
   * Return the name of a card. Screen readers read it with the handle, and
   * after a move.
   * @type {(item: Item) => string}
   */
  export let itemToString = (item) => String(item.id);

  /**
   * Whether a card can go to another column. Return the reason to say why not.
   * @type {(item: Item, column: BoardColumn) => boolean | string}
   */
  export let canMove = () => true;

  /**
   * The height of a card, as a CSS length. A card with more in it grows. With
   * a height, a column with a limit of 6 or less also shows its free places.
   * @type {string | undefined}
   */
  export let cardHeight = undefined;

  /**
   * Specify the heading level of the column titles.
   * Defaults to the level of the current `Section`, or `3` outside one.
   * @type {2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /**
   * Return the number of cards beside a column's title.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, limit: number | undefined, locale?: string) => string}
   */
  export let countText = (count, limit, locale) =>
    limit === undefined
      ? count.toLocaleString(locale)
      : `${count.toLocaleString(locale)} of ${limit.toLocaleString(locale)}`;

  /**
   * Return the name of a card's handle, and of its menu.
   * @type {(name: string) => string}
   */
  export let moveText = (name) => `Move ${name}`;

  /** Specify the text of the menu item that moves a card up */
  export let moveUpText = "Move up";

  /** Specify the text of the menu item that moves a card down */
  export let moveDownText = "Move down";

  /**
   * Return the text of the menu item that moves a card to a column.
   * @type {(column: string) => string}
   */
  export let moveToText = (column) => `Move to ${column}`;

  /** Specify the reason a column that has reached its limit takes no card */
  export let fullText = "Full";

  /** Specify the reason shown when `canMove` returns `false` */
  export let refusedText = "Not possible";

  /**
   * Return what screen readers read after a move.
   * `locale` is the one of `setLocaleContext`.
   * @type {(name: string, column: string, position: number, total: number, locale?: string) => string}
   */
  export let movedText = (name, column, position, total, locale) =>
    `${name} moved to ${column}, ${position.toLocaleString(locale)} of ${total.toLocaleString(locale)}`;

  /**
   * Return what screen readers read when a move wasn't saved.
   * @type {(name: string) => string}
   */
  export let failedText = (name) => `${name} couldn't be moved`;

  /** Set an id for the board */
  export let id = useId("board");

  /**
   * Obtain a reference to the board's HTML element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import Portal from "../Portal/Portal.svelte";
  import { getNavStores } from "../UIShell/nav-store.js";
  import { FLOATING_PORTAL_Z_INDEX } from "../constants/layout.js";
  import BuiltinDraggable from "../icons/Draggable.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { slideIntoWindow } from "../utils/fit-align.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { pressDrag } from "../utils/press-drag.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { groupByColumn, moveItem } from "./board-items.js";

  const localeContext = getLocaleContext();
  /** Past this limit, free places would fill the page. */
  const MAX_PLACES = 6;
  const CARD = ".bx--board__item";
  const HANDLE = ".bx--board__handle";
  const CONTROLS =
    "a, button, input, label, select, summary, textarea, [contenteditable], [role=button], [tabindex]";

  const dispatch = createEventDispatcher();
  const { Draggable = BuiltinDraggable } = getIconContext();
  const { shellBottom } = getNavStores();
  const announcer = createAnnouncerChannel(() => ref);

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  /**
   * A move the page hasn't saved yet.
   * @type {{ id: Item["id"]; to: Item["column"]; index: number } | null}
   */
  let pending = null;

  /** @typedef {{ item: any; dx: number; dy: number; width: number; height: number }} Held */

  /**
   * The card that is dragged.
   * @type {Held | null}
   */
  let held = null;
  let left = 0;
  let top = 0;

  /**
   * The column under the pointer, and the place in it.
   * @type {{ column: any; index: number } | null}
   */
  let over = null;

  /** @type {HTMLElement | null} */
  let anchor = null;
  let open = false;
  /** @type {HTMLUListElement | null} */
  let menuRef = null;
  /** @type {{ destroy: () => void } | undefined} */
  let sliding;
  /** @type {any} */
  let menuId;

  // On a phone, a wide menu fits at neither side of its handle.
  $: keepInWindow(menuRef);

  $: level =
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 3);
  // From the current items, so that what the page changes meanwhile shows.
  $: shown =
    (pending &&
      moveItem(items, pending.id, pending.to, pending.index)?.items) ||
    items;
  $: lists = groupByColumn(shown, columns);

  $: menuCard = shown.find((item) => item.id === menuId);
  $: if (!menuCard) open = false;
  $: menuList = (menuCard && lists.get(menuCard.column)) ?? [];
  $: menuIndex = menuCard ? menuList.indexOf(menuCard) : -1;
  $: menuReasons = findReasons(menuCard, columns, lists, [
    canMove,
    fullText,
    refusedText,
  ]);

  $: heldItem = held?.item;
  $: heldReasons = findReasons(heldItem, columns, lists, [
    canMove,
    fullText,
    refusedText,
  ]);
  $: heldReason = over ? heldReasons.get(over.column) : undefined;
  $: mark =
    held && over && !heldReason ? findMark(held.item, over, lists) : null;

  /**
   * Why a card can't go to a column, by the id of the column.
   * @param {Item | undefined} item
   * @param {ReadonlyArray<BoardColumn>} columns
   * @param {Map<any, Item[]>} lists
   * @param {unknown[]} [_changes]
   * @returns {Map<any, string>}
   */
  function findReasons(item, columns, lists, _changes) {
    const reasons = new Map();
    if (!item) return reasons;
    for (const column of columns) {
      if (column.id === item.column) continue;
      const count = lists.get(column.id)?.length ?? 0;
      if (column.limit !== undefined && count >= column.limit) {
        reasons.set(column.id, fullText);
        continue;
      }
      const answer = canMove(item, column);
      if (answer !== true) reasons.set(column.id, answer || refusedText);
    }
    return reasons;
  }

  /**
   * Where the card would land: before a card, after the last one, or in the
   * first free place.
   * @param {Item} item
   * @param {{ column: any; index: number }} to
   * @param {Map<any, Item[]>} lists
   * @returns {{ column: any; before?: any; place: boolean } | null}
   */
  function findMark(item, { column, index }, lists) {
    const list = lists.get(column) ?? [];
    const peers = list.filter((other) => other.id !== item.id);
    const stays = item.column === column;
    if (stays && list.findIndex((other) => other.id === item.id) === index) {
      return null;
    }
    if (index < peers.length) {
      return { column, before: peers[index].id, place: false };
    }
    return { column, place: !stays };
  }

  /**
   * @param {BoardColumn} column
   * @param {number} count
   * @param {string | undefined} height
   */
  function countPlaces({ limit }, count, height) {
    if (!height || limit === undefined || limit > MAX_PLACES) return [];
    return Array.from(
      { length: Math.max(limit - count, 0) },
      (_, index) => index,
    );
  }

  /** @param {HTMLElement | null} menu */
  function keepInWindow(menu) {
    sliding?.destroy();
    sliding = menu ? slideIntoWindow(menu) : undefined;
  }

  function columnRefs() {
    return [...(ref?.querySelectorAll(".bx--board__column") ?? [])].filter(
      (section) => section.closest(".bx--board") === ref,
    );
  }

  /** @param {Element} column */
  function cardRefs(column) {
    return [...column.querySelectorAll(CARD)].filter(
      (card) => card.closest(".bx--board__column") === column,
    );
  }

  /**
   * The card an element is in.
   * @param {Element} element
   */
  function cardAt(element) {
    const card = element.closest(CARD);
    const section = card?.closest(".bx--board__column");
    if (!card || !section) return null;
    const column = columns[columnRefs().indexOf(section)];
    const item = lists.get(column?.id)?.[cardRefs(section).indexOf(card)];
    return item ? { item, card } : null;
  }

  /** @param {Item["id"]} cardId */
  function handleOf(cardId) {
    for (const [index, section] of columnRefs().entries()) {
      const list = lists.get(columns[index]?.id) ?? [];
      const at = list.findIndex((item) => item.id === cardId);
      if (at !== -1) return cardRefs(section)[at]?.querySelector(HANDLE);
    }
    return null;
  }

  /**
   * @param {Item["id"]} cardId
   * @param {boolean} focusVisible
   */
  function focusHandle(cardId, focusVisible) {
    const handle = /** @type {HTMLElement | null} */ (handleOf(cardId));
    /** @type {FocusOptions & { focusVisible?: boolean }} */
    const options = focusVisible ? {} : { focusVisible };
    handle?.focus(options);
  }

  /**
   * @param {Item} item
   * @param {BoardColumn["id"]} to
   * @param {number} index
   * @param {boolean} [focusVisible]
   */
  async function move(item, to, index, focusVisible = true) {
    const change = moveItem(shown, item.id, to, index);
    const reasons = findReasons(item, columns, lists);
    if (pending || !change || reasons.has(to)) return;
    const name = itemToString(item);
    /** @type {Promise<boolean> | null} */
    let saved = null;
    dispatch("move", {
      id: item.id,
      from: item.column,
      to,
      index: change.index,
      items: change.items,
      /** @param {Promise<unknown>} promise */
      waitUntil(promise) {
        saved = Promise.resolve(promise).then(
          () => true,
          () => false,
        );
      },
    });
    if (saved) pending = { id: item.id, to, index: change.index };
    await tick();
    focusHandle(item.id, focusVisible);
    if (saved) {
      const done = await saved;
      const hadFocus = document.activeElement === handleOf(item.id);
      pending = null;
      await tick();
      if (!ref) return;
      // A card that goes back to its column is a new element.
      if (hadFocus) focusHandle(item.id, focusVisible);
      if (!done) {
        announcer.announce(failedText(name));
        return;
      }
    }
    const list = lists.get(to) ?? [];
    const position = list.findIndex((other) => other.id === item.id);
    const column = columns.find((other) => other.id === to);
    // The page may have left the card where it was.
    if (position === -1 || !column) return;
    announcer.announce(
      movedText(
        name,
        column.title,
        position + 1,
        list.length,
        $localeContext.locale,
      ),
    );
  }

  /** @type {import("../utils/press-drag.js").PressDragOptions<Held>} */
  const dragOptions = {
    touch: true,
    sideways: true,
    onPress({ target, pointerType, clientX, clientY }) {
      if (pending || !(target instanceof Element)) return null;
      const found = cardAt(target);
      if (!found) return null;
      if (!target.closest(HANDLE)) {
        // A finger on the card scrolls the page.
        if (pointerType === "touch") return null;
        const control = target.closest(CONTROLS);
        if (control && found.card.contains(control)) return null;
      }
      const box = found.card.getBoundingClientRect();
      return {
        item: found.item,
        dx: clientX - box.left,
        dy: clientY - box.top,
        width: box.width,
        height: box.height,
      };
    },
    onStart(item) {
      open = false;
      held = item;
      document.getSelection()?.removeAllRanges();
    },
    onMove: aim,
    onEnd(dropped, { item }) {
      const to = over;
      held = null;
      over = null;
      if (dropped && to) move(item, to.column, to.index, false);
    },
  };

  /**
   * @param {{ x: number; y: number }} point
   * @param {Held} drag
   */
  function aim({ x, y }, { item, dx, dy }) {
    left = x - dx;
    top = y - dy;
    const sections = columnRefs();
    const at = sections.findIndex((section) => {
      const box = section.getBoundingClientRect();
      return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
    });
    const column = columns[at]?.id;
    if (column === undefined) {
      over = null;
      return;
    }
    const list = lists.get(column) ?? [];
    let index = 0;
    for (const [cardIndex, card] of cardRefs(sections[at]).entries()) {
      if (list[cardIndex]?.id === item.id) continue;
      const box = card.getBoundingClientRect();
      if (y > box.top + box.height / 2) index += 1;
    }
    if (over?.column !== column || over.index !== index) {
      over = { column, index };
    }
  }

  /**
   * @param {MouseEvent & { currentTarget: HTMLElement }} event
   * @param {Item} item
   */
  function toggleMenu({ currentTarget }, item) {
    if (pending) return;
    if (open && menuId === item.id) {
      open = false;
      return;
    }
    menuId = item.id;
    anchor = currentTarget;
    open = true;
  }

  onMount(() => {
    const disconnect = announcer.connect();
    return () => {
      disconnect();
      sliding?.destroy();
    };
  });
</script>

<div
  bind:this={ref}
  {id}
  class:bx--board={true}
  class:bx--board--dragging={held !== null}
  role="group"
  aria-label={labelText || undefined}
  {...$$restProps}
  style:--ccs-board-columns={columns.length}
  style:--ccs-board-card={cardHeight}
  style:--ccs-board-sticky-offset="{$shellBottom}px"
>
  <div class:bx--board__scroller={true} use:pressDrag={dragOptions}>
    <div class:bx--board__columns={true}>
      {#each columns as column (column.id)}
        {@const list = lists.get(column.id) ?? []}
        {@const places = countPlaces(column, list.length, cardHeight)}
        {@const target = mark?.column === column.id ? mark : null}
        {@const atEnd = target !== null && target.before === undefined}
        {@const inPlace =
          atEnd && target.place && (places.length > 0 || list.length === 0)}
        <section
          class:bx--board__column={true}
          class:bx--board__column--refused={heldReasons.has(column.id)}
          aria-labelledby="{id}-{column.id}"
        >
          <div class:bx--board__header={true}>
            <svelte:element
              this={`h${level}`}
              use:titleWhenTruncated
              id="{id}-{column.id}"
              class:bx--board__title={true}
            >
              {column.title}
            </svelte:element>
            <bdi class:bx--board__count={true}
              >{countText(
                list.length,
                column.limit,
                $localeContext.locale,
              )}</bdi
            >
          </div>
          <!-- Safari drops the role of a list without markers. -->
          <ul role="list" class:bx--board__list={true}>
            {#each list as item (item.id)}
              <li
                class:bx--board__item={true}
                class:bx--board__item--held={held?.item.id === item.id}
                class:bx--board__item--before={target !== null &&
                  !atEnd &&
                  target.before === item.id}
                aria-busy={pending?.id === item.id || undefined}
              >
                <div class:bx--board__card={true}>
                  <div class:bx--board__content={true}><slot {item} /></div>
                  <button
                    type="button"
                    class:bx--board__handle={true}
                    aria-label={moveText(itemToString(item))}
                    aria-haspopup="menu"
                    aria-expanded={open && menuId === item.id}
                    aria-disabled={pending !== null || undefined}
                    on:click={(event) => toggleMenu(event, item)}
                  >
                    <Draggable />
                  </button>
                </div>
              </li>
            {/each}
            {#if atEnd && !inPlace}
              <li class:bx--board__line={true} aria-hidden="true"></li>
            {/if}
            {#if inPlace && places.length === 0 && held}
              <li
                class:bx--board__place={true}
                class:bx--board__place--target={true}
                aria-hidden="true"
                style:min-block-size="{held.height}px"
              ></li>
            {/if}
            {#each places as place (place)}
              <li
                class:bx--board__place={true}
                class:bx--board__place--target={inPlace && place === 0}
                aria-hidden="true"
              ></li>
            {/each}
          </ul>
          {#if $$slots.columnEnd}
            <slot name="columnEnd" {column} />
          {/if}
        </section>
      {/each}
    </div>
  </div>
</div>

{#if held}
  <Portal target={ref?.closest("dialog") ?? null}>
    <div
      class:bx--board__lifted={true}
      class:bx--board__lifted--refused={heldReason !== undefined}
      aria-hidden="true"
      inert
      style:z-index={FLOATING_PORTAL_Z_INDEX}
      style:left="{left}px"
      style:top="{top}px"
      style:inline-size="{held.width}px"
    >
      <div class:bx--board__card={true} style:min-block-size="{held.height}px">
        <div class:bx--board__content={true}><slot item={heldItem} /></div>
        <span class:bx--board__handle={true}><Draggable /></span>
      </div>
      {#if heldReason}
        <span class:bx--board__reason={true}>{heldReason}</span>
      {/if}
    </div>
  </Portal>
{/if}

<Menu
  {anchor}
  bind:open
  bind:ref={menuRef}
  intrinsicWidth
  intrinsicAlign="start"
  class="bx--board__menu"
  labelText={menuCard ? moveText(itemToString(menuCard)) : ""}
>
  {#if menuCard}
    <MenuItem
      labelText={moveUpText}
      disabled={menuIndex === 0}
      on:click={() => move(menuCard, menuCard.column, menuIndex - 1)}
    />
    <MenuItem
      labelText={moveDownText}
      disabled={menuIndex === menuList.length - 1}
      on:click={() => move(menuCard, menuCard.column, menuIndex + 1)}
    />
    <MenuDivider />
    {#each columns.filter(({ id }) => id !== menuCard.column) as column (column.id)}
      {@const reason = menuReasons.get(column.id)}
      <MenuItem
        labelText={moveToText(column.title)}
        disabled={reason !== undefined}
        on:click={() => move(menuCard, column.id, Number.POSITIVE_INFINITY)}
      >
        <svelte:fragment slot="shortcutChildren">
          {#if reason}<bdi>{reason}</bdi>{/if}
        </svelte:fragment>
      </MenuItem>
    {/each}
  {/if}
</Menu>
