<script>
  /**
   * @template {import("./DataTable.svelte").DataTableRow} [Row=import("./DataTable.svelte").DataTableRow]
   * @restProps {button}
   */

  /**
   * @event change
   * @type {object}
   * @property {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>} headers
   * @property {import("../utils/column-settings.js").ColumnSettings} settings
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "tab-key"} trigger
   */

  /**
   * @typedef {"columnsShown" | "columnsWithoutRoom" | "columnWithoutRoom" | "fitColumns" | "columnsFitted" | "resetColumns" | "columnsReset" | "columnsPinnedStart" | "columnsNotPinned" | "columnsPinnedEnd" | "findColumn" | "noColumns" | "columnActions" | "moveUp" | "moveDown" | "pinStart" | "pinEnd" | "unpin" | "columnPosition" | "columnPinnedStart" | "columnPinnedEnd" | "columnUnpinned"} ToolbarColumnSettingsTranslationId
   */

  /**
   * @typedef {object} ToolbarColumnSettingsTranslationParams
   * @property {string} [name] - Name of the column
   * @property {string} [search] - The text in the search field
   * @property {number} [position]
   * @property {number} [shown] - Number of columns in the table
   * @property {number} [count] - Number of columns that left for lack of room
   * @property {number} [total] - Number of columns
   */

  /**
   * Bind the table's header definitions.
   * Pass the same array to `DataTable`.
   * @type {ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>}
   * @bindable writable
   */
  export let headers = [];

  /**
   * Specify the settings that Reset goes back to.
   * Unset, it goes back to the `headers` this started with.
   * @type {import("../utils/column-settings.js").ColumnSettings | undefined}
   */
  export let defaultSettings = undefined;

  /**
   * Specify the columns that can't be hidden, by key. They can still move.
   * @type {ReadonlyArray<string>}
   */
  export let lockedKeys = [];

  /** Specify the accessible name of the button, and the panel's heading. */
  export let labelText = "Columns";

  /**
   * Specify the panel alignment relative to the button.
   * @type {"start" | "end"}
   */
  export let align = "end";

  /**
   * Set to `true` to open the panel.
   * @bindable writable
   */
  export let open = false;

  /**
   * Obtain a reference to the button HTML element.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    columnsShown: "columnsShown",
    columnsWithoutRoom: "columnsWithoutRoom",
    columnWithoutRoom: "columnWithoutRoom",
    fitColumns: "fitColumns",
    columnsFitted: "columnsFitted",
    resetColumns: "resetColumns",
    columnsReset: "columnsReset",
    columnsPinnedStart: "columnsPinnedStart",
    columnsNotPinned: "columnsNotPinned",
    columnsPinnedEnd: "columnsPinnedEnd",
    findColumn: "findColumn",
    noColumns: "noColumns",
    columnActions: "columnActions",
    moveUp: "moveUp",
    moveDown: "moveDown",
    pinStart: "pinStart",
    pinEnd: "pinEnd",
    unpin: "unpin",
    columnPosition: "columnPosition",
    columnPinnedStart: "columnPinnedStart",
    columnPinnedEnd: "columnPinnedEnd",
    columnUnpinned: "columnUnpinned",
  });

  /**
   * Override the texts of the panel. Unset, it uses `setTranslateContext`,
   * which receives the same id and `params`, then English.
   * @type {(id: ToolbarColumnSettingsTranslationId, params: ToolbarColumnSettingsTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) =>
        String(
          params[
            /** @type {keyof ToolbarColumnSettingsTranslationParams} */ (key)
          ] ?? "",
        ),
      )
    );
  };

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import { readable } from "svelte/store";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import Popover from "../Popover/Popover.svelte";
  import Search from "../Search/Search.svelte";
  import BuiltinColumnIcon from "../icons/ColumnIcon.svelte";
  import BuiltinDraggable from "../icons/Draggable.svelte";
  import BuiltinFitToWidth from "../icons/FitToWidth.svelte";
  import BuiltinOverflowMenuVertical from "../icons/OverflowMenuVertical.svelte";
  import BuiltinReset from "../icons/Reset.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import {
    applyColumnSettings,
    moveColumn,
    setColumnHidden,
    toColumnSettings,
  } from "../utils/column-settings.js";
  import { deepEqual } from "../utils/deep-equal.js";
  import { focusQuietly, initialFocus } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { pressDrag } from "../utils/press-drag.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import { headerText } from "./data-table-utils.js";
  import { orderByPin } from "./pinned-columns.js";

  /** @typedef {import("./DataTable.svelte").DataTableHeader<any>} Header */
  /** @typedef {"start" | "end" | undefined} Side */

  const {
    Column: ColumnIcon = BuiltinColumnIcon,
    Draggable = BuiltinDraggable,
    FitToWidth = BuiltinFitToWidth,
    OverflowMenuVertical = BuiltinOverflowMenuVertical,
    Reset = BuiltinReset,
  } = getIconContext();
  const translate = getTranslateContext();

  /** @type {Record<ToolbarColumnSettingsTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.columnsShown]: "{shown} of {total} shown",
    [translationIds.columnsWithoutRoom]: "{count} without room",
    [translationIds.columnWithoutRoom]: "No room",
    [translationIds.fitColumns]: "Fit all columns",
    [translationIds.columnsFitted]: "Columns fitted",
    [translationIds.resetColumns]: "Reset columns",
    [translationIds.columnsReset]: "Columns reset",
    [translationIds.columnsPinnedStart]: "Pinned to start",
    [translationIds.columnsNotPinned]: "Not pinned",
    [translationIds.columnsPinnedEnd]: "Pinned to end",
    [translationIds.findColumn]: "Find a column",
    [translationIds.noColumns]: "No columns match “{search}”.",
    [translationIds.columnActions]: "Move or pin {name}",
    [translationIds.moveUp]: "Move up",
    [translationIds.moveDown]: "Move down",
    [translationIds.pinStart]: "Pin to start",
    [translationIds.pinEnd]: "Pin to end",
    [translationIds.unpin]: "Unpin",
    [translationIds.columnPosition]: "{name}, position {position} of {total}",
    [translationIds.columnPinnedStart]: "{name} pinned to start",
    [translationIds.columnPinnedEnd]: "{name} pinned to end",
    [translationIds.columnUnpinned]: "{name} unpinned",
  };

  /** The panel has a search field from this many columns on. */
  const SEARCH_FROM = 20;

  /** @type {ReadonlyArray<{ side: Side; caption: ToolbarColumnSettingsTranslationId }>} */
  const SIDES = [
    { side: "start", caption: "columnsPinnedStart" },
    { side: undefined, caption: "columnsNotPinned" },
    { side: "end", caption: "columnsPinnedEnd" },
  ];

  const dispatch = createEventDispatcher();
  /** @type {import("svelte/store").Readable<{ fit: () => void; reset: () => void } | null>} */
  const columnSizing =
    getContext("carbon:DataTable")?.columnSizing ?? readable(null);
  /** @type {import("svelte/store").Readable<ReadonlySet<string>>} */
  const droppedColumns =
    getContext("carbon:DataTable")?.droppedColumns ?? readable(new Set());
  const noRoomId = useId("column-settings-no-room");
  const announcer = createAnnouncerChannel(() => ref);
  const startSettings = toColumnSettings(headers);

  /** @type {null | HTMLDivElement} */
  let panel = null;
  /** @type {null | HTMLDivElement} */
  let list = null;
  let search = "";

  // The table shows them in this order.
  $: listed = orderByPin(headers.filter((header) => !header.empty));
  $: total = listed.length;
  $: checked = listed.filter((header) => !header.columnHidden);
  $: withoutRoom = checked.filter((header) =>
    $droppedColumns.has(header.key),
  ).length;
  $: shown = checked.length - withoutRoom;
  $: buttonLabel = $$restProps["aria-label"] ?? labelText;
  $: buttonText =
    withoutRoom > 0
      ? `${buttonLabel}, ${translateWithId("columnsWithoutRoom", { count: withoutRoom })}`
      : buttonLabel;
  $: hasPins = listed.some((header) => header.columnPinned);
  $: query = search.trim().toLowerCase();
  $: groups = SIDES.map(({ side, caption }) => ({
    side: side ?? "none",
    caption,
    columns: listed.filter(
      (header) =>
        header.columnPinned === side &&
        headerText(header).toLowerCase().includes(query),
    ),
  })).filter(({ columns }) => columns.length > 0);

  $: if (open) start();

  async function start() {
    search = "";
    await tick();
    initialFocus({ container: panel })?.focus({ preventScroll: true });
  }

  /** @param {"escape-key" | "outside-click" | "tab-key"} trigger */
  function close(trigger) {
    open = false;
    if (trigger !== "outside-click") ref?.focus();
    dispatch("close", { trigger });
  }

  /** @param {ReadonlyArray<Header>} next */
  function commit(next) {
    headers = next;
    dispatch("change", { headers, settings: toColumnSettings(headers) });
  }

  function reset() {
    const next = applyColumnSettings(headers, defaultSettings ?? startSettings);
    if (!deepEqual(toColumnSettings(next), toColumnSettings(headers))) {
      commit(next);
    }
    $columnSizing?.reset();
    announcer.announce(translateWithId("columnsReset", {}));
  }

  function fit() {
    $columnSizing?.fit();
    announcer.announce(translateWithId("columnsFitted", {}));
  }

  /**
   * @param {string} key
   * @param {{ pinned: Side; next?: string; after?: boolean }} place
   */
  function move(key, place) {
    const header = listed.find((header) => header.key === key);
    if (!header) return;
    const next = moveColumn(headers, key, place);
    const order = orderByPin(next.filter((header) => !header.empty));
    const isRepinned = header.columnPinned !== place.pinned;
    if (!isRepinned && order.every(({ key }, i) => key === listed[i].key)) {
      return;
    }
    commit(next);

    const name = headerText(header);
    const position = translateWithId("columnPosition", {
      name,
      position: order.findIndex((header) => header.key === key) + 1,
      total,
    });
    const pinned = translateWithId(
      place.pinned === "start"
        ? "columnPinnedStart"
        : place.pinned === "end"
          ? "columnPinnedEnd"
          : "columnUnpinned",
      { name },
    );
    announcer.announce(isRepinned ? `${pinned}. ${position}` : position);
  }

  // One menu serves every column.
  let menuOpen = false;
  /** @type {null | HTMLButtonElement} */
  let menuAnchor = null;
  let menuKey = "";
  $: menuHeader = listed.find((header) => header.key === menuKey);
  $: menuSide = menuHeader?.columnPinned;
  $: menuPeers = listed.filter((header) => header.columnPinned === menuSide);
  $: menuIndex = menuPeers.findIndex((header) => header.key === menuKey);

  /**
   * @param {MouseEvent & { currentTarget: HTMLButtonElement }} event
   * @param {string} key
   */
  function toggleMenu({ currentTarget }, key) {
    menuOpen = !(menuOpen && menuKey === key);
    menuAnchor = currentTarget;
    menuKey = key;
  }

  /**
   * A move from the menu. The row is in a new place, or a new element, so its
   * button takes the focus again.
   * @param {{ pinned: Side; next?: string; after?: boolean }} place
   */
  async function moveFromMenu(place) {
    const key = menuKey;
    move(key, place);
    await tick();
    const button = rows()
      .find((row) => row.dataset.key === key)
      ?.querySelector("button");
    if (!button) return;
    focusQuietly(button, { preventScroll: true });
    button.scrollIntoView({ block: "nearest" });
  }

  /**
   * Next to the group's edge, where a column that is pinned or unpinned goes.
   * @param {Side} side
   * @param {"first" | "last"} edge
   */
  function edgeOf(side, edge) {
    const keys = listed
      .filter((header) => header.columnPinned === side)
      .map((header) => header.key);
    const after = edge === "last";
    return {
      pinned: side,
      next: after ? keys[keys.length - 1] : keys[0],
      after,
    };
  }

  function rows() {
    return [
      .../** @type {NodeListOf<HTMLElement>} */ (
        list?.querySelectorAll("[data-key]") ?? []
      ),
    ];
  }

  /** @type {null | string} */
  let draggedKey = null;
  /**
   * The column that the dragged one goes next to.
   * @type {null | { key: string; after: boolean }}
   */
  let over = null;

  /** @type {import("../utils/press-drag.js").PressDragOptions<string>} */
  const dragOptions = {
    touch: true,
    onPress({ target }) {
      return target instanceof Element &&
        target.closest(".bx--column-settings__handle")
        ? target.closest("li")?.dataset.key
        : null;
    },
    onStart(key) {
      menuOpen = false;
      draggedKey = key;
    },
    onMove({ y }) {
      over = null;
      let nearest = Number.POSITIVE_INFINITY;
      for (const row of rows()) {
        const { top, height } = row.getBoundingClientRect();
        const distance = y - (top + height / 2);
        if (Math.abs(distance) >= nearest) continue;
        nearest = Math.abs(distance);
        over = { key: row.dataset.key ?? "", after: distance >= 0 };
      }
    },
    onEnd(dropped, key) {
      const target = listed.find((header) => header.key === over?.key);
      if (dropped && over && target) {
        move(key, {
          pinned: target.columnPinned,
          next: over.key,
          after: over.after,
        });
      }
      draggedKey = null;
      over = null;
    },
  };

  /** @param {CustomEvent<{ target: HTMLElement }>} event */
  function handleOutsideClick({ detail: { target } }) {
    // The button closes the panel itself, and a column's menu is outside it.
    if (ref?.contains(target) || target.closest(".bx--menu")) return;
    close("outside-click");
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (!open) return;
    if (event.key === "Escape" && !isImeComposition(event)) {
      event.stopPropagation();
      close("escape-key");
    } else if (event.key === "Tab" && event.target !== ref) {
      const stops = [...(panel?.querySelectorAll(selectorTabbable) ?? [])];
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (event.target !== edge) return;
      // Going on, Tab moves from the button to what comes after it.
      if (event.shiftKey) event.preventDefault();
      close("tab-key");
    }
  }

  onMount(() => announcer.connect());
</script>

<div class:bx--column-settings-container={true}>
  <button
    bind:this={ref}
    type="button"
    {...$$restProps}
    class={[
      "bx--overflow-menu bx--toolbar-action",
      open && "bx--overflow-menu--open",
      $$restProps.class,
    ]
      .filter(Boolean)
      .join(" ")}
    aria-haspopup="dialog"
    aria-expanded={open ? "true" : "false"}
    aria-label={buttonText}
    on:click={() => {
      open = !open;
    }}
    on:keydown={handleKeydown}
  >
    <svelte:component
      this={ColumnIcon}
      title={withoutRoom > 0 ? buttonText : labelText}
      class="bx--overflow-menu__icon"
    />
    {#if withoutRoom > 0}
      <span aria-hidden="true" class:bx--column-settings__left={true}
        >{withoutRoom}</span
      >
    {/if}
  </button>
  <Popover
    {open}
    portalPopover
    align="bottom-{align}"
    on:click:outside={handleOutsideClick}
  >
    <div
      bind:this={panel}
      role="dialog"
      aria-label={labelText}
      tabindex="-1"
      class:bx--column-settings={true}
      class:bx--column-settings--dragging={draggedKey !== null}
      on:keydown={handleKeydown}
    >
      <div class:bx--column-settings__header={true}>
        <h2 class:bx--column-settings__heading={true}>{labelText}</h2>
        <span dir="auto" class:bx--column-settings__count={true}
          >{translateWithId("columnsShown", { shown, total })}</span
        >
        {#if $columnSizing}
          <button
            type="button"
            class:bx--column-settings__button={true}
            aria-label={translateWithId("fitColumns", {})}
            title={translateWithId("fitColumns", {})}
            on:click={fit}
          >
            <svelte:component this={FitToWidth} />
          </button>
        {/if}
        <button
          type="button"
          class:bx--column-settings__button={true}
          aria-label={translateWithId("resetColumns", {})}
          title={translateWithId("resetColumns", {})}
          on:click={reset}
        >
          <svelte:component this={Reset} />
        </button>
      </div>
      {#if total >= SEARCH_FROM}
        <Search
          size="sm"
          labelText={translateWithId("findColumn", {})}
          placeholder={translateWithId("findColumn", {})}
          bind:value={search}
        />
      {/if}
      <div
        bind:this={list}
        use:pressDrag={dragOptions}
        class:bx--column-settings__list={true}
      >
        {#each groups as { side, caption, columns } (side)}
          {#if hasPins}
            <div aria-hidden="true" class:bx--column-settings__caption={true}>
              {translateWithId(caption, {})}
            </div>
          {/if}
          <ul aria-label={hasPins ? translateWithId(caption, {}) : labelText}>
            {#each columns as header (header.key)}
              {@const name = headerText(header)}
              {@const noRoom =
                !header.columnHidden && $droppedColumns.has(header.key)
                  ? `${noRoomId}-${listed.indexOf(header)}`
                  : undefined}
              {@const isOver =
                over?.key === header.key && draggedKey !== header.key}
              <li
                data-key={header.key}
                class:bx--column-settings__row={true}
                class:bx--column-settings__row--dragged={draggedKey ===
                  header.key}
                class:bx--column-settings__row--before={isOver && !over?.after}
                class:bx--column-settings__row--after={isOver && over?.after}
              >
                <span
                  aria-hidden="true"
                  class:bx--column-settings__handle={true}
                >
                  <svelte:component this={Draggable} />
                </span>
                <Checkbox
                  noMargin
                  labelText={name}
                  checked={!header.columnHidden}
                  aria-describedby={noRoom}
                  disabled={(!header.columnHidden && checked.length === 1) ||
                    lockedKeys.includes(header.key)}
                  on:check={({ detail }) =>
                    commit(setColumnHidden(headers, header.key, !detail))}
                />
                {#if noRoom}
                  <span id={noRoom} class:bx--column-settings__no-room={true}
                    >{translateWithId("columnWithoutRoom", { name })}</span
                  >
                {/if}
                <button
                  type="button"
                  class:bx--column-settings__button={true}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen && menuKey === header.key
                    ? "true"
                    : "false"}
                  aria-label={translateWithId("columnActions", { name })}
                  on:click={(event) => toggleMenu(event, header.key)}
                >
                  <svelte:component this={OverflowMenuVertical} />
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class:bx--column-settings__none={true}>
            {translateWithId("noColumns", { search: search.trim() })}
          </p>
        {/each}
      </div>
      <Menu
        anchor={menuAnchor}
        bind:open={menuOpen}
        intrinsicWidth
        intrinsicAlign="end"
        labelText={translateWithId("columnActions", {
          name: menuHeader && headerText(menuHeader),
        })}
      >
        <MenuItem
          labelText={translateWithId("moveUp", {})}
          disabled={menuIndex <= 0}
          on:click={() =>
            moveFromMenu({
              pinned: menuSide,
              next: menuPeers[menuIndex - 1].key,
            })}
        />
        <MenuItem
          labelText={translateWithId("moveDown", {})}
          disabled={menuIndex === menuPeers.length - 1}
          on:click={() =>
            moveFromMenu({
              pinned: menuSide,
              next: menuPeers[menuIndex + 1].key,
              after: true,
            })}
        />
        <MenuDivider />
        {#if menuSide !== "start"}
          <MenuItem
            labelText={translateWithId("pinStart", {})}
            on:click={() => moveFromMenu(edgeOf("start", "last"))}
          />
        {/if}
        {#if menuSide !== "end"}
          <MenuItem
            labelText={translateWithId("pinEnd", {})}
            on:click={() => moveFromMenu(edgeOf("end", "first"))}
          />
        {/if}
        {#if menuSide !== undefined}
          <MenuItem
            labelText={translateWithId("unpin", {})}
            on:click={() =>
              moveFromMenu(
                edgeOf(undefined, menuSide === "start" ? "first" : "last"),
              )}
          />
        {/if}
      </Menu>
    </div>
  </Popover>
</div>
