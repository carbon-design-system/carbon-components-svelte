<script>
  /**
   * @template {DashboardTile} [Tile=DashboardTile]
   */

  /**
   * @typedef {object} DashboardTile
   * @property {string | number} id
   * @property {1 | 2 | 3 | 4} width - How many quarters of the page the tile takes.
   */

  /**
   * Tiles in one order, from a quarter of the page to its full width. While `editing`, the reader moves a tile by dragging it, and also changes its width or removes it with the menu of its handle.
   * @restProps {div}
   * @slot {{ tile: Tile }} - The content of a tile, such as a `Card` or a `KpiCard`. It fills the height of its row.
   */

  /**
   * @event change - Dispatched when the reader changes the page. The grid doesn't change `tiles`: set them to the ones in the event.
   * @type {object}
   * @property {Tile["id"]} id
   * @property {"move" | "width" | "remove"} action
   * @property {Tile[]} tiles - The tiles after the change.
   */

  /** Specify the name of the page for screen readers */
  export let labelText = "";

  /**
   * The tiles, in order. A tile that doesn't fit in the rest of a row starts
   * the next one.
   * @type {ReadonlyArray<Tile>}
   */
  export let tiles = [];

  /**
   * Set to `true` to let the reader arrange the tiles. Their content doesn't
   * react meanwhile.
   */
  export let editing = false;

  /**
   * Return the name of a tile. It is on the handle, and beside the pointer
   * while the tile is dragged.
   * @type {(tile: Tile) => string}
   */
  export let tileToString = (tile) => String(tile.id);

  /**
   * Return the name of a tile's handle, and of its menu.
   * @type {(name: string) => string}
   */
  export let changeText = (name) => `Change ${name}`;

  /** Specify the text of the menu item that moves a tile one place back */
  export let moveEarlierText = "Move earlier";

  /** Specify the text of the menu item that moves a tile one place on */
  export let moveLaterText = "Move later";

  /** Specify the name of the widths in the menu, for screen readers */
  export let widthText = "Width";

  /** Specify the text of the width of one quarter */
  export let quarterText = "Quarter";

  /** Specify the text of the width of two quarters */
  export let halfText = "Half";

  /** Specify the text of the width of three quarters */
  export let threeQuartersText = "Three quarters";

  /** Specify the text of the width of four quarters */
  export let fullWidthText = "Full width";

  /** Specify the text of the menu item that removes a tile */
  export let removeText = "Remove";

  /**
   * Return what screen readers read after a move.
   * @type {(name: string, position: number, total: number) => string}
   */
  export let movedText = (name, position, total) =>
    `${name} moved, ${position} of ${total}`;

  /**
   * Return what screen readers read after a new width.
   * @type {(name: string, width: string) => string}
   */
  export let resizedText = (name, width) => `${name}, ${width.toLowerCase()}`;

  /**
   * Return what screen readers read after a tile was removed.
   * @type {(name: string) => string}
   */
  export let removedText = (name) => `${name} removed`;

  /**
   * Obtain a reference to the grid's HTML element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * Scroll to a tile and focus its handle, such as after adding the tile.
   * Does nothing unless the grid is `editing`.
   * @type {(id: Tile["id"]) => Promise<void>}
   * @example
   * ```svelte
   * <DashboardGrid bind:this={grid} {tiles} editing />
   * <button on:click={() => { tiles = [...tiles, tile]; grid.focusTile(tile.id); }}>
   *   Add tile
   * </button>
   * ```
   */
  export async function focusTile(id) {
    await tick();
    const index = tiles.findIndex((tile) => tile.id === id);
    itemRefs()[index]?.scrollIntoView?.({ block: "nearest" });
    focusHandle(index);
  }

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import MenuItemRadioGroup from "../Menu/MenuItemRadioGroup.svelte";
  import Portal from "../Portal/Portal.svelte";
  import { getNavStores } from "../UIShell/nav-store.js";
  import { FLOATING_PORTAL_Z_INDEX } from "../constants/layout.js";
  import BuiltinDraggable from "../icons/Draggable.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { getIconContext } from "../utils/icon-context.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { pressDrag } from "../utils/press-drag.js";
  import { findDrop, moveTile } from "./dashboard-layout.js";

  const ITEM = ".bx--dashboard-grid__item";
  const HANDLE = ".bx--dashboard-grid__handle";
  /** @type {ReadonlyArray<1 | 2 | 3 | 4>} */
  const WIDTHS = [1, 2, 3, 4];

  const dispatch = createEventDispatcher();
  const { Draggable = BuiltinDraggable } = getIconContext();
  const { shellBottom } = getNavStores();
  const layoutDirection = getLayoutDirection();
  const announcer = createAnnouncerChannel(() => ref);

  /** @type {HTMLUListElement | null} */
  let listRef = null;

  /** @typedef {{ id: any; rtl: boolean }} Held */

  /**
   * The tile that is dragged.
   * @type {Held | null}
   */
  let held = null;
  let x = 0;
  let y = 0;

  /**
   * Where the tile goes, with the line in the coordinates of the grid.
   * @type {import("./dashboard-layout.js").Drop | null}
   */
  let drop = null;

  /** @type {HTMLElement | null} */
  let anchor = null;
  let open = false;
  let columns = 4;
  /** @type {any} */
  let menuId;

  $: widthTexts = [quarterText, halfText, threeQuartersText, fullWidthText];
  $: menuIndex = tiles.findIndex((tile) => tile.id === menuId);
  $: menuTile = tiles[menuIndex];
  $: if (!menuTile || !editing) open = false;
  $: heldTile = held ? tiles.find((tile) => tile.id === held?.id) : undefined;

  function itemRefs() {
    return [...(listRef?.children ?? [])];
  }

  /**
   * @param {number} index
   * @param {boolean} [focusVisible]
   */
  function focusHandle(index, focusVisible = true) {
    const handle = /** @type {HTMLElement | null | undefined} */ (
      itemRefs()[index]?.querySelector(HANDLE)
    );
    /** @type {FocusOptions & { focusVisible?: boolean }} */
    const options = focusVisible ? {} : { focusVisible };
    handle?.focus(options);
  }

  /**
   * @param {Tile} tile
   * @param {"move" | "width" | "remove"} action
   * @param {ReadonlyArray<Tile> | null} next
   * @param {boolean} [focusVisible]
   */
  async function change(tile, action, next, focusVisible) {
    if (!next || !editing) return;
    const { id } = tile;
    const from = tiles.indexOf(tile);
    const name = tileToString(tile);
    dispatch("change", { id, action, tiles: next });
    await tick();
    const index = tiles.findIndex((other) => other.id === id);
    if (index === -1) {
      focusHandle(Math.min(from, tiles.length - 1));
      announcer.announce(removedText(name));
      return;
    }
    focusHandle(index, focusVisible);
    // The page may have left the tile as it was.
    if (action === "move" && index !== from) {
      announcer.announce(movedText(name, index + 1, tiles.length));
    } else if (action === "width" && tiles[index].width !== tile.width) {
      announcer.announce(resizedText(name, widthTexts[tiles[index].width - 1]));
    }
  }

  /**
   * @param {Tile} tile
   * @param {1 | 2 | 3 | 4} width
   */
  function resize(tile, width) {
    if (tile.width === width) return;
    change(
      tile,
      "width",
      tiles.map((other) => (other === tile ? { ...other, width } : other)),
    );
  }

  function countColumns() {
    if (!listRef) return 1;
    return getComputedStyle(listRef).gridTemplateColumns.split(" ").length;
  }

  /** @type {import("../utils/press-drag.js").PressDragOptions<Held>} */
  const dragOptions = {
    touch: true,
    onPress({ target, pointerType }) {
      if (!editing || !(target instanceof Element)) return null;
      // A finger on the tile scrolls the page.
      if (pointerType === "touch" && !target.closest(HANDLE)) return null;
      const item = target.closest(ITEM);
      const tile = item && tiles[itemRefs().indexOf(item)];
      if (!tile) return null;
      const rtl = resolveLayoutDirection($layoutDirection, ref) === "rtl";
      return { id: tile.id, rtl };
    },
    onStart(tile) {
      open = false;
      held = tile;
      document.getSelection()?.removeAllRanges();
    },
    onMove(point, { id, rtl }) {
      ({ x, y } = point);
      const origin = ref?.getBoundingClientRect();
      if (!origin) return;
      drop = findDrop({
        tiles,
        boxes: itemRefs().map((item) => {
          const box = item.getBoundingClientRect();
          return {
            left: box.left - origin.left,
            right: box.right - origin.left,
            top: box.top - origin.top,
            bottom: box.bottom - origin.top,
          };
        }),
        id,
        point: { x: x - origin.left, y: y - origin.top },
        columns: countColumns(),
        rtl,
      });
    },
    onEnd(dropped, { id }) {
      const index = drop?.index;
      held = null;
      drop = null;
      const tile = tiles.find((other) => other.id === id);
      if (dropped && tile && index !== undefined) {
        change(tile, "move", moveTile(tiles, id, index), false);
      }
    },
  };

  /**
   * @param {MouseEvent & { currentTarget: HTMLElement }} event
   * @param {Tile} tile
   */
  function toggleMenu({ currentTarget }, { id }) {
    if (open && menuId === id) {
      open = false;
      return;
    }
    columns = countColumns();
    menuId = id;
    anchor = currentTarget;
    open = true;
  }

  onMount(() => announcer.connect());
</script>

<div
  bind:this={ref}
  class:bx--dashboard-grid={true}
  class:bx--dashboard-grid--editing={editing}
  class:bx--dashboard-grid--dragging={held !== null}
  role="group"
  aria-label={labelText || undefined}
  {...$$restProps}
  style:--ccs-dashboard-grid-sticky-offset="{$shellBottom}px"
  use:pressDrag={dragOptions}
>
  <!-- Safari drops the role of a list without markers. -->
  <ul bind:this={listRef} role="list" class:bx--dashboard-grid__list={true}>
    {#each tiles as tile (tile.id)}
      <li
        class:bx--dashboard-grid__item={true}
        class:bx--dashboard-grid__item--2={tile.width === 2}
        class:bx--dashboard-grid__item--3={tile.width === 3}
        class:bx--dashboard-grid__item--4={tile.width === 4}
        class:bx--dashboard-grid__item--held={held?.id === tile.id}
      >
        <div
          class:bx--dashboard-grid__content={true}
          inert={editing || undefined}
        >
          <slot {tile} />
        </div>
        {#if editing}
          <button
            type="button"
            class:bx--dashboard-grid__handle={true}
            aria-label={changeText(tileToString(tile))}
            aria-haspopup="menu"
            aria-expanded={open && menuId === tile.id}
            on:click={(event) => toggleMenu(event, tile)}
          >
            <Draggable />
          </button>
        {/if}
      </li>
    {/each}
  </ul>
  {#if drop}
    <div
      class:bx--dashboard-grid__line={true}
      aria-hidden="true"
      style:left="{drop.line.left}px"
      style:top="{drop.line.top}px"
      style:width="{drop.line.width}px"
      style:height="{drop.line.height}px"
    ></div>
  {/if}
</div>

{#if held && heldTile}
  <Portal target={ref?.closest("dialog") ?? null}>
    <div
      class:bx--dashboard-grid__lifted={true}
      class:bx--dashboard-grid__lifted--rtl={held.rtl}
      dir={held.rtl ? "rtl" : "ltr"}
      aria-hidden="true"
      style:z-index={FLOATING_PORTAL_Z_INDEX}
      style:--ccs-dashboard-grid-x="{x}px"
      style:--ccs-dashboard-grid-y="{y}px"
    >
      <span class:bx--dashboard-grid__name={true}>{tileToString(heldTile)}</span
      >
      <Draggable />
    </div>
  </Portal>
{/if}

<Menu
  {anchor}
  bind:open
  intrinsicWidth
  intrinsicAlign="start"
  labelText={menuTile ? changeText(tileToString(menuTile)) : ""}
>
  {#if menuTile}
    <MenuItem
      labelText={moveEarlierText}
      disabled={menuIndex === 0}
      on:click={() =>
        change(menuTile, "move", moveTile(tiles, menuId, menuIndex - 1))}
    />
    <MenuItem
      labelText={moveLaterText}
      disabled={menuIndex === tiles.length - 1}
      on:click={() =>
        change(menuTile, "move", moveTile(tiles, menuId, menuIndex + 1))}
    />
    <MenuDivider />
    {#if columns > 1}
      <MenuItemRadioGroup
        labelText={widthText}
        selectedId={String(menuTile.width)}
      >
        {#each WIDTHS as width (width)}
          <MenuItem
            id={String(width)}
            labelText={widthTexts[width - 1]}
            on:click={() => resize(menuTile, width)}
          />
        {/each}
      </MenuItemRadioGroup>
      <MenuDivider />
    {/if}
    <MenuItem
      labelText={removeText}
      on:click={() =>
        change(
          menuTile,
          "remove",
          tiles.filter((tile) => tile !== menuTile),
        )}
    />
  {/if}
</Menu>
