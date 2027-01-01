<script>
  /**
   * The `items` of a `HeaderSwitcher`: a list, with a search field above it
   * for a long one, and the slot of the menu below it.
   */

  /**
   * Set an id for the `listbox`
   * @type {string}
   */
  export let id;

  /** Specify the label of the list */
  export let labelText = "";

  /** @type {ReadonlyArray<import("./HeaderSwitcher.svelte").HeaderSwitcherItem>} */
  export let items = [];

  /** @type {any} */
  export let selectedId = undefined;

  /** @type {ReadonlyArray<any>} */
  export let recentIds = [];

  /** @type {import("../utils/match-words.js").ItemSearch<any> | undefined} */
  export let search = undefined;

  export let searchThreshold = 10;

  /** @type {"loading" | "error" | undefined} */
  export let status = undefined;

  export let searchLabelText = "";
  export let clearSearchText = "";
  export let recentText = "";

  /** @type {(count: number) => string} */
  export let allText;

  /** @type {(value: string) => string} */
  export let similarText;

  /** @type {(value: string) => string} */
  export let noResultsText;

  /** @type {(count: number) => string} */
  export let filterResultsText;

  export let emptyText = "";
  export let loadingText = "";
  export let errorText = "";
  export let retryText = "";

  /** Set to `true` to draw the slot below the list */
  export let footer = false;

  /** Set to `true` in a `SideNav`, where Tab leaves the list open */
  export let inSideNav = false;

  /**
   * Called with the chosen item. Return `false` to stop a link.
   * @type {(item: any) => boolean}
   */
  export let onPick;

  /**
   * Called when Tab or Alt+ArrowUp leaves the menu
   * @type {() => void}
   */
  export let onLeave;

  /**
   * Called by the button of the error
   * @type {() => void}
   */
  export let onRetry;

  import { afterUpdate, onMount, tick } from "svelte";
  import ListBoxSearch from "../ListBox/ListBoxSearch.svelte";
  import { isPhone } from "../ListBox/full-screen.js";
  import {
    fitTouchRow,
    MENU_PAGE_STEP,
    shouldVirtualizeMenu,
  } from "../ListBox/list-box-utils.js";
  import {
    createGroupRows,
    isGroupHeader,
    orderByGroup,
    splitGroupRuns,
  } from "../ListBox/menu-groups.js";
  import { pickRecent } from "../ListBox/menu-search.js";
  import { createMenuWindow } from "../ListBox/menu-window.js";
  import SkeletonText from "../SkeletonText/SkeletonText.svelte";
  import VirtualWindow from "../VirtualList/VirtualWindow.svelte";
  import { RESULTS_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { clampIndex } from "../utils/clamp-index.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isModifiedClick } from "../utils/modified-click.js";
  import { moveIndex } from "../utils/move-index.js";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import {
    createTypeaheadBuffer,
    isTypeaheadKey,
    typeaheadIndex,
  } from "../utils/typeahead.js";
  import HeaderSwitcherRows from "./HeaderSwitcherRows.svelte";

  /** @typedef {import("./HeaderSwitcher.svelte").HeaderSwitcherItem} Item */
  /**
   * A recent item is in the list twice, so a row has its own id.
   * @typedef {{ id: string, item: Item, group?: string }} Entry
   */

  /** The heights in css/_header-switcher.scss, in pixels. */
  const ROW_HEIGHT = 40;
  const TWO_LINE_ROW_HEIGHT = 48;
  const ROWS_IN_VIEW = 6.5;
  const RECENT_LIMIT = 3;
  const SKELETON_ROWS = [0, 1, 2];

  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLDivElement} */
  let listRef = null;
  /** @type {null | HTMLInputElement} */
  let fieldRef = null;
  let query = "";
  let scrollTop = 0;
  /** @type {string | null} */
  let highlightedId = null;
  let placedQuery = "";
  let scrolledRow = -1;
  let hadField = false;
  /** @type {null | import("../ListBox/menu-window.js").MenuWindow<any>} */
  let menuWindow = null;
  /** @type {null | import("../ListBox/menu-window.js").MenuWindowState<any>} */
  let windowState = null;

  const typeahead = createTypeaheadBuffer();
  const buildGroupRows = createGroupRows();
  const announcer = createAnnouncerChannel(() => rootRef);

  onMount(() => {
    const disconnect = announcer.connect();
    return () => {
      disconnect();
      typeahead.clear();
      menuWindow?.destroy();
    };
  });

  $: hasField = !!search && items.length >= searchThreshold;
  $: if (!hasField) query = "";
  $: text = query.trim();
  /** @type {import("../utils/match-words.js").ItemSearchResult<Item> | null} */
  let found = null;
  $: found =
    search && text !== "" ? search(items, text, { itemToString }) : null;
  $: similarMessage = found?.similar ? similarText(text) : "";
  $: recent = hasField
    ? pickRecent(
        items.filter((item) => item.id !== selectedId),
        recentIds,
      )
    : null;
  $: entries = found
    ? found.items.map((item) => toEntry(item, similarMessage))
    : [
        ...[...(recent ?? [])].slice(0, RECENT_LIMIT).map((item) => ({
          ...toEntry(item, recentText),
          id: `r-${item.id}`,
        })),
        ...groupEntries(items, hasField ? allText : undefined),
      ];
  $: twoLine = items.some((item) => item.description);
  $: tall = inSideNav || twoLine;
  $: rowHeight = fitTouchRow(tall ? TWO_LINE_ROW_HEIGHT : ROW_HEIGHT);
  $: groupRows = entries.some((entry) => entry.group)
    ? buildGroupRows(entries)
    : null;
  $: rows = groupRows ? groupRows.rows : entries;

  $: highlightedId = placeHighlight(entries, text, hasField, selectedId);
  $: highlightedIndex = entries.findIndex(({ id }) => id === highlightedId);
  $: optionId = highlightedIndex > -1 ? `${id}-${highlightedId}` : undefined;

  $: shouldVirtualize = shouldVirtualizeMenu({ items, virtualize: undefined });
  $: if (shouldVirtualize && !menuWindow) {
    menuWindow = createMenuWindow({
      getContainer: () => listRef,
      onScrollTop: (value) => (scrollTop = value),
      onState: (value) => (windowState = value),
    });
  }
  $: windowState =
    shouldVirtualize && menuWindow
      ? menuWindow.update({
          items: rows,
          getKey: (row) => row.id,
          shouldVirtualize,
          virtualize: {
            itemHeight: rowHeight,
            containerHeight: rowHeight * ROWS_IN_VIEW,
          },
          // A header isn't as high as a row, so the rows are measured.
          wrapOptions: !!groupRows,
          scrollTop,
        })
      : null;
  $: virtual = windowState?.isVirtualized ? windowState : null;
  $: runs = splitGroupRuns(
    virtual ? virtual.itemsToRender : rows,
    virtual ? virtual.startIndex : 0,
    groupRows,
  );

  $: loading = status === "loading";
  $: failed = status === "error";
  $: message = found ? noResultsText(text) : loading || failed ? "" : emptyText;
  $: if (found) {
    announcer.announce(
      found.items.length === 0
        ? noResultsText(text)
        : `${similarMessage} ${filterResultsText(found.items.length)}`.trim(),
      { debounce: RESULTS_ANNOUNCE_DELAY_MS },
    );
  } else {
    announcer.announce(
      failed ? errorText : loading && items.length === 0 ? loadingText : "",
    );
  }

  afterUpdate(() => {
    if (hasField !== hadField) {
      hadField = hasField;
      // The items came while the list had the focus.
      if (document.activeElement === listRef) focus();
    }
    const row =
      groupRows && highlightedIndex > -1
        ? groupRows.rowIndexByItem[highlightedIndex]
        : highlightedIndex;
    if (row !== scrolledRow) {
      // Going up, the header of the first row in a group comes into view too.
      const header = row < scrolledRow && isGroupHeader(rows[row - 1]);
      scrolledRow = row;
      if (row > -1) scrollToRow(header ? row - 1 : row);
    }
    menuWindow?.sync();
  });

  /**
   * @param {Item} item
   * @param {string | undefined} group
   * @returns {Entry}
   */
  function toEntry(item, group) {
    return { id: `i-${item.id}`, item, group };
  }

  /**
   * @param {ReadonlyArray<Item>} all
   * @param {typeof allText | undefined} headerText
   * @returns {Entry[]}
   */
  function groupEntries(all, headerText) {
    const ungrouped = all.filter((item) => !item.group).length;
    const header =
      headerText && ungrouped > 0 ? headerText(ungrouped) : undefined;
    return orderByGroup(all, (item) => item.group).map((item) =>
      toEntry(item, item.group || header),
    );
  }

  /**
   * The first one found while something is typed. Without a field, the
   * current one. New `items` leave the highlight on its row.
   * @param {Entry[]} entries
   * @param {string} text
   * @param {boolean} hasField
   * @param {any} selectedId
   */
  function placeHighlight(entries, text, hasField, selectedId) {
    if (text === placedQuery) {
      if (entries.some(({ id }) => id === highlightedId)) return highlightedId;
    } else {
      placedQuery = text;
      scrollTop = 0;
      scrolledRow = -1;
      if (listRef) listRef.scrollTop = 0;
    }
    if (text === "" && hasField) return null;
    const current =
      text === ""
        ? entries.find(({ item }) => item.id === selectedId)
        : undefined;
    return (current ?? entries[0])?.id ?? null;
  }

  /** @param {Item} item */
  function itemToString(item) {
    return item.text;
  }

  /** @param {number} row */
  function scrollToRow(row) {
    if (virtual) {
      tick().then(() => menuWindow?.scrollIntoView(row, "nearest"));
      return;
    }
    const node = listRef?.querySelector(`[data-virtual-index="${row}"]`);
    if (node instanceof HTMLElement) {
      scrollIntoViewWithin(node, ".bx--header-switcher__list");
    }
  }

  /** The focus goes to the field, or to the list, where it opens no keyboard. */
  export function focus() {
    const target = hasField && !isPhone() ? fieldRef : listRef;
    target?.focus({ preventScroll: true });
  }

  /** @param {number} index */
  function highlight(index) {
    highlightedId = entries[index]?.id ?? null;
  }

  /** @param {KeyboardEvent} event */
  async function pickHighlighted(event) {
    const entry = entries[highlightedIndex];
    if (!entry) return;
    if (!entry.item.href) {
      onPick(entry.item);
      return;
    }
    const { altKey, ctrlKey, metaKey, shiftKey } = event;
    const link = () => document.getElementById(`${id}-${entry.id}`);
    if (!link()) {
      // Scrolled away, so the row isn't drawn.
      menuWindow?.scrollIntoView(
        groupRows
          ? groupRows.rowIndexByItem[highlightedIndex]
          : highlightedIndex,
        "nearest",
      );
      await tick();
    }
    link()?.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        altKey,
        ctrlKey,
        metaKey,
        shiftKey,
      }),
    );
  }

  /**
   * @param {MouseEvent} event
   * @param {Item} item
   */
  function handleClick(event, item) {
    if (item.href && isModifiedClick(event)) return;
    if (onPick(item)) return;
    event.preventDefault();
    // A side nav closes for a link that is pressed in it.
    if (inSideNav) event.stopPropagation();
  }

  /**
   * On the field and on the list. A handled key doesn't reach the menu, which
   * moves the focus between the items of the slot.
   * @param {KeyboardEvent} event
   */
  function handleKeydown(event) {
    if (isImeComposition(event)) return;
    const { key } = event;
    const inField = event.target === fieldRef;
    if (key === "Escape") {
      if (query === "") return;
      query = "";
    } else if (key === "ArrowUp" && event.altKey) {
      onLeave();
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      highlight(
        moveIndex(
          highlightedIndex,
          key === "ArrowDown" ? 1 : -1,
          entries.length,
        ),
      );
    } else if (key === "PageDown" || key === "PageUp") {
      highlight(
        clampIndex(
          highlightedIndex,
          key === "PageDown" ? MENU_PAGE_STEP : -MENU_PAGE_STEP,
          entries.length,
        ),
      );
    } else if (key === "Enter" || (key === " " && !inField)) {
      pickHighlighted(event);
    } else if (inField) {
      return;
    } else if (key === "Home" || key === "End") {
      highlight(key === "Home" ? 0 : entries.length - 1);
    } else if (hasField && isTypeaheadKey(event)) {
      query += key;
      fieldRef?.focus();
    } else if (isTypeaheadKey(event)) {
      highlight(
        typeaheadIndex({
          items: entries,
          query: typeahead.push(key),
          itemToString: ({ item }) => itemToString(item),
          index: highlightedIndex,
          isDisabled: () => false,
        }),
      );
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  /** @param {KeyboardEvent} event */
  function handleTab(event) {
    if (event.key !== "Tab" || !rootRef || inSideNav) return;
    /** @type {EventTarget[]} */
    const stops = [...rootRef.querySelectorAll(selectorTabbable)];
    const index = event.target ? stops.indexOf(event.target) : -1;
    if (index === -1) return;
    const next = stops[index + (event.shiftKey ? -1 : 1)];
    if (next instanceof HTMLElement) {
      // Safari skips buttons.
      event.preventDefault();
      next.focus();
    } else {
      onLeave();
    }
  }

  function retry() {
    // The button goes away with the error.
    listRef?.focus();
    onRetry();
  }

  /** @param {Event & { currentTarget: HTMLElement }} event */
  function handleScroll(event) {
    scrollTop = event.currentTarget.scrollTop;
    menuWindow?.noteScroll(scrollTop);
  }
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  bind:this={rootRef}
  class:bx--header-switcher__items={true}
  on:keydown={handleTab}
>
  {#if hasField}
    <ListBoxSearch
      id="{id}-search"
      labelText={searchLabelText}
      clearText={clearSearchText}
      listId={id}
      highlightedId={optionId}
      bind:value={query}
      bind:ref={fieldRef}
      on:keydown={handleKeydown}
    />
  {/if}
  {#if failed}
    <div class:bx--header-switcher__error={true}>
      <span>{errorText}</span>
      <button
        type="button"
        class:bx--header-switcher__retry={true}
        on:click={retry}>{retryText}</button
      >
    </div>
  {/if}
  <div
    bind:this={listRef}
    role="listbox"
    {id}
    tabindex={hasField ? -1 : 0}
    aria-label={labelText}
    aria-busy={loading || undefined}
    aria-activedescendant={optionId}
    class:bx--header-switcher__list={true}
    class:bx--header-switcher__list--tall={tall}
    on:keydown={handleKeydown}
    on:scroll={handleScroll}
  >
    {#if virtual}
      <VirtualWindow
        totalHeight={virtual.totalHeight}
        offsetY={virtual.offsetY}
        {scrollTop}
        pinned={virtual.isPinned}
        measured={virtual.isMeasured}
      >
        <HeaderSwitcherRows
          {id}
          {runs}
          {groupRows}
          {selectedId}
          {highlightedId}
          {found}
          count={entries.length}
          onClick={handleClick}
        />
      </VirtualWindow>
    {:else}
      <HeaderSwitcherRows
        {id}
        {runs}
        {groupRows}
        {selectedId}
        {highlightedId}
        {found}
        onClick={handleClick}
      />
      {#if loading && items.length === 0}
        {#each SKELETON_ROWS as row (row)}
          <div
            role="presentation"
            aria-hidden="true"
            class:bx--header-switcher__skeleton={true}
          >
            <SkeletonText width="50%" noMargin />
            <SkeletonText width="35%" noMargin />
          </div>
        {/each}
      {/if}
    {/if}
  </div>
  {#if entries.length === 0 && message}
    <p class:bx--header-switcher__message={true}>{message}</p>
  {/if}
  {#if groupRows}
    {#each groupRows.headers as header, i (header.id)}
      <span id="{id}-group-{i}" hidden>{header.group}</span>
    {/each}
  {/if}
  {#if footer}
    <div class:bx--header-switcher__footer={true}><slot /></div>
  {/if}
</div>
