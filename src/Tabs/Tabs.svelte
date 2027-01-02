<script>
  /** @typedef {"moveHeading" | "moveLeft" | "moveRight" | "moveToStart" | "moveToEnd" | "tabMoved" | "moveCanceled"} TabsTranslationId */

  /** @typedef {{ name?: string; position?: number; total?: number; locale?: string }} TabsTranslationParams */

  /**
   * @event {number} change - Dispatched when the selected tab changes, with its index.
   * @event {{ id: string; label: string; disabled: boolean; hasSecondaryLabel: boolean; index: number }} dismiss - Dispatched when the user dismisses a tab. Remove it from your tabs.
   * @event {{ id: string; index: number; ids: string[] }} move - Dispatched when the user moves a tab of a `reorderable` list. Put your tabs in the order of `ids`.
   * @restProps {div}
   * @slot {{}} actions - Buttons at the inline end of the tab bar, outside the tab list. They are not tabs: Tab moves to them after the tab list, and arrow keys skip them.
   * @slot {{ close: () => void }} listFooter - Actions below the list of `overflow="list"`, such as a button that closes tabs. Call `close` to close the list and return focus to its button.
   */

  /**
   * Specify the selected tab index.
   * Prefer `selectedId` when tabs can be added, removed or reordered: an
   * index then points at a different tab. Ignored when `selectedId` is set.
   * @bindable writable
   */
  export let selected = 0;

  /**
   * Specify the selected tab by id. Prefer it to `selected`.
   * When set, takes precedence over `selected` and stays on the same logical
   * tab as tabs are added or removed. Pair with a stable `id` on each `Tab`.
   * @bindable writable
   * @type {string | undefined}
   */
  export let selectedId = undefined;

  /**
   * Choose whether arrow keys change the selection on focus.
   * Defaults to `"automatic"`. Set to `"manual"` so arrow keys only move
   * focus; press Enter or Space to select.
   * Ignored when `navigation` is set.
   * @type {"automatic" | "manual"}
   */
  export let activation = "automatic";

  /**
   * Specify the type of tabs.
   * @type {"default" | "container"}
   */
  export let type = "default";

  /**
   * Set to `true` to render the tabs as page navigation: a list of links
   * where the selected link has `aria-current="page"`, instead of a tab list
   * that switches panels in place. Links keep the browser's Tab order and
   * arrow keys do not move between them. Give each `Tab` an `href`, set
   * `selected` or `selectedId` from the current route, and label the
   * navigation with `aria-label`.
   */
  export let navigation = false;

  /**
   * Set to `true` to link the selected tab to the URL hash. After mount, a
   * hash that matches a `Tab` `id` selects that tab and scrolls it into
   * view, and each later `hashchange` selects the matching tab. Selecting
   * a tab writes its `id` to the hash with `history.replaceState`, so tab
   * switches add no history entries and the rest of the URL stays. A hash
   * that matches no enabled tab is ignored. The server can't read the
   * hash, so it renders `selected` or `selectedId`, and the hash takes
   * over after mount. Give each `Tab` a stable `id`.
   * Ignored when `navigation` is set.
   */
  export let hashLinked = false;

  /** Set to `true` to render a dismiss button for each tab */
  export let dismissible = false;

  /**
   * Specify the accessible name of each tab's dismiss button.
   * Receives the tab's `label`, which is empty when the tab has none.
   * @type {(label: string) => string}
   */
  export let dismissText = function dismissText(label) {
    return label ? `Dismiss ${label}` : "Dismiss tab";
  };

  /**
   * Specify what screen readers hear after the name of an `unsaved` tab
   */
  export let unsavedText = "not saved";

  /**
   * Specify what screen readers hear after the name of a `pinned` tab
   */
  export let pinnedText = "pinned";

  /**
   * Set to `true` to let the reader move the tabs: by dragging, from the menu
   * of a right click or Shift+F10, and with Ctrl or Command, Shift and an
   * arrow key, Home or End. Change your tabs in the `move` event. Pinned tabs
   * move among themselves. Give each `Tab` a stable `id`.
   * Ignored when `navigation` is set. `TabsVertical` doesn't have it.
   */
  export let reorderable = false;

  /**
   * Override the texts of moving a tab. Unset, it uses `setTranslateContext`,
   * which receives the same id and `params`, then English.
   * @type {(id: TabsTranslationId, params?: TabsTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params = {}) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value = params[/** @type {keyof TabsTranslationParams} */ (key)];
        return typeof value === "number"
          ? value.toLocaleString(params.locale ?? "en-US")
          : (value ?? "");
      })
    );
  };

  /**
   * Default translation ids.
   * @type {{ moveHeading: "moveHeading"; moveLeft: "moveLeft"; moveRight: "moveRight"; moveToStart: "moveToStart"; moveToEnd: "moveToEnd"; tabMoved: "tabMoved"; moveCanceled: "moveCanceled" }}
   */
  export const translationIds = {
    moveHeading: "moveHeading",
    moveLeft: "moveLeft",
    moveRight: "moveRight",
    moveToStart: "moveToStart",
    moveToEnd: "moveToEnd",
    tabMoved: "tabMoved",
    moveCanceled: "moveCanceled",
  };

  /**
   * Specify how to reach tabs that don't fit.
   * - `"scroll"`: buttons at both ends of the row scroll it
   * - `"list"`: a button at the end shows the number of tabs, and opens a
   *   list of all of them to search in
   *
   * Ignored when `navigation` is set.
   * @type {"scroll" | "list"}
   */
  export let overflow = "scroll";

  /**
   * Set props for the list of `overflow="list"`, a `Dropdown`, such as
   * `labelText`, `searchLabelText` and `noResultsText`.
   * @type {undefined | Partial<import("../Dropdown/Dropdown.svelte").DropdownProps<any>>}
   */
  export let listProps = undefined;

  /**
   * Specify the place of a `secondaryLabel`: a second line below the label,
   * for container tabs, or beside it, for tabs of any type.
   * @type {"below" | "end"}
   */
  export let secondaryLabelPosition = "below";

  /** Set to `true` for tabs to span the full width of the container */
  export let fullWidth = false;

  /**
   * Set to `true` to render icon-only tabs.
   * Each `Tab` displays only its `icon`; the `label` is used as the accessible
   * name and the tooltip shown on hover and focus.
   */
  export let iconOnly = false;

  /**
   * Specify the icon size for icon-only tabs.
   * `"lg"` uses the large scale (48px tabs with a 20px icon);
   * the default scale is 40px tabs with a 16px icon.
   * Only applies when `iconOnly` is `true`.
   * @type {"default" | "lg"}
   */
  export let iconSize = "default";

  /**
   * Specify the size of the tabs. Unset by default, which preserves the
   * original unsized height. Line tabs (`type="default"`) support up to
   * `"lg"`; container tabs support the full range up to `"xl"` — an
   * out-of-range value clamps to the type's max.
   * @type {"sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  import {
    afterUpdate,
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { derived, get, writable } from "svelte/store";
  import BuiltinChevronLeft from "../icons/ChevronLeft.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { batchStoreUpdates } from "../utils/batch-store-updates.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import {
    computeScrollOverflow,
    scrollByViewport,
    scrollIntoViewX,
  } from "../utils/horizontal-scroll.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { keyBy } from "../utils/key-by.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { noop } from "../utils/noop.js";
  import { observeDomOrder } from "../utils/observe-dom-order.js";
  import { resolveIdSelection } from "../utils/resolve-id-selection.js";
  import { resolveTabsSize } from "../utils/resolve-tabs-size.js";
  import { rovingFocus } from "../utils/roving-focus.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { syncDomOrder } from "../utils/sync-dom-order.js";
  import { createTabsInitClaims } from "../utils/tabs-init-claims.js";
  import { createTabsRegistration } from "../utils/tabs-registration.js";
  import { provideTooltipGroup } from "../utils/tooltip-group.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import { withLocale } from "../utils/with-locale.js";
  import { lazyTabsList } from "./lazy-tabs-list.js";
  import { lazyTabsReorder } from "./lazy-tabs-reorder.js";

  const {
    ChevronLeft = BuiltinChevronLeft,
    ChevronRight = BuiltinChevronRight,
  } = getIconContext();

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();
  const localeContext = getLocaleContext();
  const translate = getTranslateContext();

  const defaultTranslations = {
    [translationIds.moveHeading]: "Move {name}",
    [translationIds.moveLeft]: "Move left",
    [translationIds.moveRight]: "Move right",
    [translationIds.moveToStart]: "Move to start",
    [translationIds.moveToEnd]: "Move to end",
    [translationIds.tabMoved]: "{name}, {position} of {total}",
    [translationIds.moveCanceled]: "Nothing moved",
  };

  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<{ id: string; label: string; disabled: boolean; hasSecondaryLabel: boolean; index: number }>>}
   */
  const tabs = writable([]);
  /** @type {import("svelte/store").Readable<Record<string, { id: string; label: string; disabled: boolean; hasSecondaryLabel: boolean; index: number }>>} */
  const tabsById = derived(tabs, (_) => keyBy(_));
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const useFullWidth = writable(fullWidth);
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const useDismissible = writable(dismissible);
  /**
   * @type {import("svelte/store").Writable<(label: string) => string>}
   */
  const useDismissText = writable(dismissText);
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const useContainer = writable(type === "container");
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const useNavigation = writable(navigation);
  /**
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const selectedTab = writable(undefined);
  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<{ id: string; index: number }>>}
   */
  const content = writable([]);
  /**
   * @type {import("svelte/store").Readable<Record<string, { id: string; index: number }>>}
   */
  const contentById = derived(content, (_) => keyBy(_));
  /**
   * Reverse lookup so each `Tab` can find its paired panel id by index.
   * @type {import("svelte/store").Readable<Record<number, string>>}
   */
  const contentByIndex = derived(content, (_) => {
    /** @type {Record<number, string>} */
    const map = {};
    for (const item of _) map[item.index] = item.id;
    return map;
  });
  /**
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const selectedContent = writable(undefined);
  // Icon-only tabs hand their tooltips off to each other, and to the rest
  // of an enclosing `TooltipGroup`.
  provideTooltipGroup();

  /** @type {null | HTMLUListElement} */
  let refTabList = null;
  /** @type {null | HTMLDivElement} */
  let refRoot = null;
  /** @type {null | HTMLDivElement} */
  let refListButton = null;

  // Carbon React v11 replaces the legacy mobile dropdown with a horizontally
  // scrollable tab list plus overflow navigation buttons. The buttons appear
  // only when the list overflows, and each one hides once that edge is reached.
  let canScrollBackward = false;
  let canScrollForward = false;
  // With `overflow="list"`: the tabs wouldn't fit without the list's button.
  let needsList = false;
  $: isOverflow = hasList ? needsList : canScrollBackward || canScrollForward;

  function updateOverflow() {
    if (!refTabList) return;
    const { scrollLeft, scrollWidth, clientWidth } = refTabList;
    if (hasList) {
      const buttonWidth = refListButton?.offsetWidth ?? 0;
      needsList = scrollWidth > clientWidth + buttonWidth + 1;
    }
    // forwardEpsilon absorbs sub-pixel widths. Firefox can report scrollWidth
    // 1px larger than clientWidth with nowhere to scroll; ignore that gap so
    // the forward button does not flicker in.
    ({ canScrollBackward, canScrollForward } = computeScrollOverflow({
      scrollLeft,
      scrollWidth,
      clientWidth,
      forwardEpsilon: 1,
    }));
  }

  let mounted = false;
  let stopObserving = noop;

  // Observing queues a measurement that runs with every other instance's in
  // one batch after layout, instead of forcing a layout per instance. Observing
  // again queues a fresh one.
  function observeOverflow() {
    stopObserving();
    stopObserving = refTabList
      ? observeResize(refTabList, handleListResize)
      : noop;
  }

  // The scroll buttons appear or hide once the list overflows, and that
  // moves the list's edges after a tab was scrolled into view. Keys
  // pressed before the first measurement leave the focused tab under a
  // button, so bring it back on each resize.
  let listWidth = 0;
  function handleListResize() {
    const wasBackward = canScrollBackward;
    const wasForward = canScrollForward;
    const neededList = needsList;
    updateOverflow();
    // A scroll button that shows or hides resizes the list in this same
    // frame, which the browser reports as a ResizeObserver loop if the
    // list is still observed. Step out until the next frame, then observe
    // again, which queues a fresh measurement of the new size.
    if (
      canScrollBackward !== wasBackward ||
      canScrollForward !== wasForward ||
      needsList !== neededList
    ) {
      stopObserving();
      const frame = requestAnimationFrame(() => {
        if (mounted) observeOverflow();
      });
      stopObserving = () => cancelAnimationFrame(frame);
    }
    const focused = refTabList?.ownerDocument.activeElement;
    // A drag scrolls the list itself, away from the focused tab.
    if (refTabList?.hasAttribute("data-tab-dragged")) {
      listWidth = refTabList.clientWidth;
      return;
    }
    if (
      focused instanceof HTMLElement &&
      focused.matches("[role='tab']") &&
      /** @type {HTMLUListElement} */ (refTabList).contains(focused)
    ) {
      scrollTabIntoView(focused);
    } else if (hasList && refTabList?.clientWidth !== listWidth) {
      // The list's button covers the end of the row once it has loaded.
      showSelectedTab();
    }
    listWidth = refTabList?.clientWidth ?? 0;
  }

  function remeasureOverflow() {
    if (mounted) observeOverflow();
  }

  // Flag to trigger DOM reordering only when tabs change.
  // This is necessary to avoid infinite loops in Svelte 5.
  let needsDomSync = false;

  /**
   * Mirror the `iconOnly` prop into the context so each `Tab` reacts to it.
   * @type {import("svelte/store").Writable<boolean>}
   */
  const useIconOnly = writable(iconOnly);

  /** @type {import("svelte/store").Writable<{ unsaved: string; pinned: string }>} */
  const markTexts = writable({ unsaved: unsavedText, pinned: pinnedText });
  /** @type {import("svelte/store").Writable<boolean>} */
  const secondaryBeside = writable(secondaryLabelPosition === "end");

  /** @type {import("svelte/store").Writable<boolean>} */
  const canMoveTabs = writable(false);

  /**
   * What the list of `overflow="list"` shows of a tab beside its label.
   * @typedef {{ secondaryLabel: string; icon: any; unsaved: boolean; pinned: boolean }} TabDetails
   */

  /** @type {import("svelte/store").Writable<ReadonlyMap<string, TabDetails>>} */
  const details = writable(new Map());
  const updateDetails = batchStoreUpdates(details);

  /** @type {(id: string, detail: TabDetails | null) => void} */
  function describe(id, detail) {
    updateDetails((current) => {
      const next = new Map(current);
      if (detail) next.set(id, detail);
      else next.delete(id);
      return next;
    });
  }

  // Batch child registration. Leave afterUpdate's syncDomOrder unbatched
  // so DOM-order correction stays synchronous.
  //
  // Set needsDomSync inside the batched update. afterUpdate runs once
  // after mount before this flush, while tabs is still [].
  // The registries hold an `index` that registrations don't carry.
  const registration =
    /** @type {ReturnType<typeof createTabsRegistration<{ id: string; label: string; disabled: boolean; hasSecondaryLabel: boolean }, { id: string }>>} */ (
      createTabsRegistration({
        tabs,
        content,
        onDomSyncNeeded: () => {
          needsDomSync = true;
        },
      })
    );

  /**
   * @type {(data: {
   *   id: string;
   *   label: string;
   *   disabled: boolean;
   *   hasSecondaryLabel: boolean;
   * }) => void}
   */
  const add = registration.add;
  /** @type {(id: string) => void} */
  const remove = registration.remove;
  /** @type {(data: { id: string }) => void} */
  const addContent = registration.addContent;
  /** @type {(id: string) => void} */
  const removeContent = registration.removeContent;

  // Tabs and panels claim their position while they initialize, so the
  // first render (server included) shows the selection. Closed on mount.
  const initialClaims = createTabsInitClaims({
    selectedTab,
    selectedContent,
    getSelection: () => ({
      selectedId,
      selectedIndex,
      hasContent: !!$$slots.content,
    }),
  });
  /** @type {(id: string) => undefined | { panelId: string | undefined }} */
  const claimTab = initialClaims.claimTab;
  /** @type {(id: string, hasOwnId: boolean) => undefined | { id: string; tabId: string | undefined }} */
  const claimPanel = initialClaims.claimPanel;

  /**
   * @type {(id: string) => void}
   */
  function update(id) {
    focusedIndex = -1;
    if (selectedId !== undefined) {
      selectedId = id;
      return;
    }
    // Ignore clicks that land before this tab's batched registration flushes.
    const tab = $tabsById[id];
    if (!tab) return;
    selectedIndex = tab.index;
  }

  /**
   * The `selectedId` last resolved. A new one may name a tab that registers
   * in the same update, so it is not replaced by a fallback until then.
   * @type {string | undefined}
   */
  let syncedId;

  /**
   * Resolve selection from `selectedId` when set; otherwise use `selected`.
   * If the selected id was removed, keep the same index (next tab) or clamp.
   * @type {() => void}
   */
  function syncSelection() {
    const idChanged = selectedId !== syncedId;
    syncedId = selectedId;
    if (selectedId === undefined) {
      selectedIndex = selected;
      return;
    }

    const resolved = resolveIdSelection({
      items: $tabs,
      selectedId,
      currentIndex: selectedIndex,
      idChanged,
    });
    if (!resolved) return;
    selectedIndex = resolved.index;
    syncedId = resolved.id;
    if (selectedId !== syncedId) selectedId = syncedId;
  }

  /**
   * Dispatch `dismiss`. When the handler removes the focused tab, move focus
   * to the tab that took its place (or the new last tab) instead of `<body>`.
   * @type {(id: string) => Promise<void>}
   */
  async function dismiss(id) {
    const tab = get(tabsById)[id];
    if (!tab) return;

    const doc = /** @type {Document} */ (refTabList?.ownerDocument);
    const hadFocus = Boolean(
      doc &&
      /** @type {HTMLUListElement} */ (refTabList).contains(doc.activeElement),
    );
    dispatch("dismiss", tab);
    if (!hadFocus) return;

    // Let the handler's removal render, then keep focus in the list.
    await tick();
    if (!refTabList || (doc.activeElement && doc.activeElement !== doc.body)) {
      return;
    }

    const items = refTabList.querySelectorAll(".bx--tabs__nav-link");
    if (items.length === 0) return;
    const next = /** @type {HTMLElement} */ (
      items[Math.min(tab.index, items.length - 1)]
    );
    next.focus({ preventScroll: true });
    scrollTabIntoView(next);
  }

  /**
   * Keep a focused tab clear of the overflow chevrons / edge fades.
   * @type {number}
   */
  const SCROLL_INTO_VIEW_MARGIN = 48;

  /**
   * Scroll the tab list so `tab` is fully visible, inset from each edge so it is
   * not tucked under an overflow button. The browser's native focus scroll moves
   * a fixed step that lags variable-width tabs, eventually pushing the focused
   * tab off-screen, so selection is scrolled explicitly instead.
   * @type {(tab: HTMLElement | null | undefined) => void}
   */
  function scrollTabIntoView(tab) {
    scrollIntoViewX(refTabList, tab, SCROLL_INTO_VIEW_MARGIN);
  }

  /**
   * Focus a tab at an absolute index without changing selection.
   * @type {(index: number) => Promise<void>}
   */
  async function focusTab(index) {
    if (index < 0 || index >= $tabs.length) return;
    focusedIndex = index;

    await tick();
    const activeTab = /** @type {HTMLElement | undefined} */ (
      refTabList?.querySelectorAll("[role='tab']")[index]
    );
    activeTab?.focus({ preventScroll: true });
    scrollTabIntoView(activeTab);
  }

  /**
   * Arrow keys move from the tab that holds focus. Fall back to the
   * manual-mode focus index, then the selection, when focus is elsewhere.
   * @type {() => number}
   */
  function getActiveIndex() {
    const items = refTabList
      ? Array.from(refTabList.querySelectorAll("[role='tab']"))
      : [];
    const index = items.indexOf(
      /** @type {Element} */ (refTabList?.ownerDocument.activeElement),
    );
    if (index >= 0) return index;
    return focusedIndex >= 0 ? focusedIndex : selectedIndex;
  }

  /**
   * Move selection/focus to a tab at an absolute index. Roving focus resolves
   * the index (skipping disabled, wrapping); selection follows focus.
   * @type {(index: number) => Promise<void>}
   */
  async function selectTab(index) {
    focusedIndex = -1;
    if (index !== selectedIndex) {
      if (selectedId === undefined) {
        selectedIndex = index;
      } else {
        const tab = $tabs[index];
        if (!tab) return;
        selectedId = tab.id;
      }
    }

    await tick();
    const activeTab = /** @type {HTMLElement | undefined} */ (
      refTabList?.querySelectorAll("[role='tab']")[index]
    );
    activeTab?.focus({ preventScroll: true });
    scrollTabIntoView(activeTab);
  }

  /**
   * The enabled tab in this list whose `id` the URL hash names.
   * @type {() => HTMLElement | undefined}
   */
  function hashTab() {
    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return undefined;
    }
    if (!id || !refTabList) return undefined;
    for (const tab of refTabList.querySelectorAll(".bx--tabs__nav-link")) {
      if (tab.id !== id) continue;
      return tab.getAttribute("aria-disabled") === "true"
        ? undefined
        : /** @type {HTMLElement} */ (tab);
    }
    return undefined;
  }

  /**
   * Select the tab the hash names, without moving focus. Reads the DOM, not
   * the registry: on mount, tabs have rendered but may not have registered.
   * @type {(scroll: boolean) => void}
   */
  function selectHashTab(scroll) {
    const tab = hashTab();
    if (!tab || !refTabList) return;
    focusedIndex = -1;
    if (selectedId === undefined) {
      selectedIndex = Array.from(
        refTabList.querySelectorAll(".bx--tabs__nav-link"),
      ).indexOf(tab);
    } else {
      selectedId = tab.id;
    }
    if (scroll) {
      tab.scrollIntoView?.({ block: "start", inline: "nearest" });
      scrollTabIntoView(tab);
    }
  }

  function handleHashChange() {
    selectHashTab(false);
  }

  let hashLinkActive = false;
  let stopHashLink = noop;
  /**
   * The selected tab last seen while linked. The selection that linking
   * starts with isn't written, so a page with no hash keeps none.
   * @type {string | undefined}
   */
  let prevLinkedTab;

  /** @type {(linked: boolean) => void} */
  function linkHash(linked) {
    if (linked === hashLinkActive) return;
    hashLinkActive = linked;
    stopHashLink();
    stopHashLink = noop;
    prevLinkedTab = undefined;
    if (!linked) return;
    prevLinkedTab = get(selectedTab);
    stopHashLink = addPooledListener("hashchange", handleHashChange);
    // Select after the flush that turned linking on, so the `$:` blocks
    // that read the selection see the change.
    tick().then(() => {
      if (hashLinkActive) selectHashTab(true);
    });
  }

  /** @type {(id: string | undefined) => void} */
  function writeHash(id) {
    if (!hashLinkActive || id === undefined || id === prevLinkedTab) return;
    const initial = prevLinkedTab === undefined;
    prevLinkedTab = id;
    if (initial) return;
    const url = new URL(window.location.href);
    url.hash = id;
    if (url.href === window.location.href) return;
    try {
      history.replaceState(history.state, "", url.href);
    } catch {
      // Some embedding contexts (a sandboxed iframe) block history updates.
    }
  }

  const tabsContext = {
    tabs,
    tabsById,
    contentById,
    contentByIndex,
    selectedTab,
    selectedContent,
    iconOnly: useIconOnly,
    useFullWidth,
    useDismissible,
    useDismissText,
    useContainer,
    navigation: useNavigation,
    secondaryLabelSupported: useContainer,
    add,
    remove,
    addContent,
    removeContent,
    claimTab,
    claimPanel,
    update,
    dismiss,
    markTexts,
    secondaryBeside,
    describe,
    reorderable: canMoveTabs,
  };

  createIdScope($$restProps.id, "tabs");
  setContext("carbon:Tabs", tabsContext);

  // Lets `TabContent` in a `PageHeader` body pair with tabs slotted into
  // its header; panels then live in the body, not beside these tabs.
  /** @type {undefined | { getBody: () => HTMLElement | null; setType: (type: string) => void; unregister: () => void }} */
  const pageHeader = getContext("carbon:PageHeader")?.registerTabs(tabsContext);

  $: pageHeader?.setType(type);

  /**
   * Sort the tab and panel registries into DOM order.
   * @type {() => void}
   */
  function syncOrder() {
    tabs.update((currentTabs) =>
      syncDomOrder({
        root: /** @type {HTMLUListElement} */ (refTabList),
        selector: ".bx--tabs__nav-link",
        items: currentTabs,
      }),
    );

    const pageHeaderBody = pageHeader?.getBody();

    if (pageHeaderBody) {
      content.update((currentContent) =>
        syncDomOrder({
          root: pageHeaderBody,
          selector: ":scope > [role='tabpanel']",
          items: currentContent,
        }),
      );
    } else if (refRoot?.parentElement) {
      content.update((currentContent) =>
        syncDomOrder({
          root: /** @type {HTMLElement} */ (
            /** @type {HTMLDivElement} */ (refRoot).parentElement
          ),
          selector: "[role='tabpanel']",
          items: currentContent,
        }),
      );
    }

    // Re-resolve after reorder so `selectedId` keeps the same logical tab.
    if (selectedId !== undefined) {
      syncSelection();
    }
  }

  afterUpdate(() => {
    // Sync DOM order with stores only when tabs are added/removed.
    // This avoids infinite loops in Svelte 5 by not running on every update.
    if (needsDomSync && refTabList) {
      needsDomSync = false;
      syncOrder();
    }

    if (selected !== selectedIndex) {
      selected = selectedIndex;
    }

    if (prevIndex > -1 && prevIndex !== selectedIndex) {
      dispatch("change", selectedIndex);
    }

    // Seed only once tabs register: until then, a `selectedId` past the
    // first tab can't resolve, and its resolution would look like a change.
    if ($tabs.length > 0) prevIndex = selectedIndex;
  });

  onMount(() => {
    initialClaims.close();
    mounted = true;
    observeOverflow();
    // A keyed reorder moves tabs without re-registering them. Keep the
    // selected tab selected at its new index. An insert or removal syncs in
    // afterUpdate instead, which keeps the index.
    const stopObservingOrder = observeDomOrder(
      /** @type {HTMLUListElement} */ (refTabList),
      {
        selector: ".bx--tabs__nav-link",
        getItems: () => get(tabs),
        onReorder: () => {
          if (needsDomSync) return;
          const id = get(selectedTab);
          syncOrder();
          const tab = id === undefined ? undefined : get(tabsById)[id];
          if (selectedId === undefined && tab) selected = tab.index;
        },
      },
    );
    return () => {
      mounted = false;
      stopObserving();
      stopObservingOrder();
      linkHash(false);
      pageHeader?.unregister();
    };
  });

  let selectedIndex = selected;
  let focusedIndex = -1;
  let prevIndex = -1;

  $: {
    if (selectedId === undefined) {
      selectedIndex = selected;
    } else {
      syncSelection();
    }
    focusedIndex = -1;
  }
  $: currentTab = $tabs[selectedIndex];
  $: currentContent = $content[selectedIndex];
  $: if (currentTab) selectedTab.set(currentTab.id);
  $: if (currentContent) selectedContent.set(currentContent.id);
  // Recompute overflow when the set of tabs changes (added/removed/relabeled).
  $: if ($tabs) {
    tick().then(remeasureOverflow);
  }
  $: if (mounted) linkHash(hashLinked && !navigation);
  $: if (mounted) writeHash($selectedTab);
  $: useFullWidth.set(fullWidth);
  $: useDismissible.set(dismissible);
  $: useDismissText.set(dismissText);
  $: useContainer.set(type === "container");
  $: useNavigation.set(navigation);
  // A tab list is not a landmark, so a consumer name goes on the list. Page
  // navigation is one, and keeps the name on the root.
  $: ({
    ariaLabel: tablistLabel,
    ariaLabelledBy: tablistLabelledby,
    ariaDescribedBy: tablistDescribedby,
    rest: tablistRootProps,
  } = splitAriaNaming($$restProps));
  $: rootProps = navigation ? $$restProps : tablistRootProps;
  $: useIconOnly.set(iconOnly);
  $: markTexts.set({ unsaved: unsavedText, pinned: pinnedText });
  $: secondaryBeside.set(secondaryLabelPosition === "end");

  $: $canMoveTabs = reorderable && !navigation;
  $: if ($canMoveTabs) lazyTabsReorder.load();
  $: movableTabs = $canMoveTabs
    ? $tabs.map(({ id, disabled }) => ({
        id,
        disabled,
        pinned: $details.get(id)?.pinned ?? false,
      }))
    : [];

  /** @param {string} id */
  function nameOf(id) {
    return $tabsById[id]?.label || slottedLabel(id);
  }

  $: hasList = overflow === "list" && !navigation;
  $: hasScrollButtons = isOverflow && !hasList;
  $: showList = isOverflow && hasList;
  $: if (showList) lazyTabsList.load();
  // The focus would go away with the list.
  $: if (!showList && refListButton?.contains(document.activeElement)) {
    findSelectedTab()?.focus({ preventScroll: true });
  }
  $: listedTabs = showList
    ? $tabs.map(({ id, label, disabled }) => ({
        ...$details.get(id),
        id,
        disabled,
        text: label || slottedLabel(id),
      }))
    : [];
  // Without scroll buttons, a tab picked in the list or from outside has to
  // come into view on its own.
  $: if (showList && $selectedTab !== undefined) showSelectedTab();

  /** @param {string} id */
  function slottedLabel(id) {
    const tab = refTabList?.ownerDocument.getElementById(id);
    return (
      tab?.querySelector(".bx--tabs__nav-item-label")?.textContent?.trim() ?? ""
    );
  }

  /** @returns {HTMLElement | null | undefined} */
  function findSelectedTab() {
    return refTabList?.querySelector(".bx--tabs__nav-link--selected");
  }

  async function showSelectedTab() {
    await tick();
    scrollTabIntoView(findSelectedTab());
  }

  $: maxSizeIndex = type === "container" ? 3 : 2;
  $: resolvedSize = resolveTabsSize(size, maxSizeIndex);
</script>

<div
  bind:this={refRoot}
  role={navigation ? "navigation" : undefined}
  class:bx--tabs={true}
  class:bx--tabs--container={type === "container"}
  class:bx--tabs--line={type !== "container"}
  class:bx--tabs--full-width={fullWidth}
  class:bx--tabs--dismissible={dismissible}
  class:bx--tabs--icon-only={iconOnly}
  class:bx--tabs--reorderable={$canMoveTabs}
  class:bx--tabs__icon--lg={iconOnly && iconSize === "lg"}
  class:bx--tabs--scrollable={isOverflow}
  class:bx--tabs--scrollable--container={isOverflow && type === "container"}
  class:bx--layout--size-sm={resolvedSize === "sm"}
  class:bx--layout--size-md={resolvedSize === "md"}
  class:bx--layout--size-lg={resolvedSize === "lg"}
  class:bx--layout--size-xl={resolvedSize === "xl"}
  {...rootProps}
>
  {#if hasScrollButtons}
    <button
      type="button"
      tabindex="-1"
      aria-hidden="true"
      class:bx--tab--overflow-nav-button={true}
      class:bx--tab--overflow-nav-button--previous={true}
      class:bx--tab--overflow-nav-button--hidden={!canScrollBackward}
      on:click={() => scrollByViewport(refTabList, -1)}
    >
      <ChevronLeft />
    </button>
    {#if type === "container"}
      <div
        class:bx--tabs__overflow-indicator--left={true}
        class:bx--tab--overflow-nav-button--hidden={!canScrollBackward}
      ></div>
    {/if}
  {/if}
  <ul
    bind:this={refTabList}
    role={navigation ? undefined : "tablist"}
    aria-label={navigation ? undefined : tablistLabel}
    aria-labelledby={navigation ? undefined : tablistLabelledby}
    aria-describedby={navigation ? undefined : tablistDescribedby}
    use:rovingFocus={{
      // Navigation links have no tab role, so arrow keys leave them alone.
      selector: "[role='tab']",
      orientation: "horizontal",
      skipDisabled: true,
      getActiveIndex,
      rtl: () => resolveLayoutDirection($layoutDirection, refTabList) === "rtl",
      onMove: (index, event) => {
        // Alt/Ctrl/Meta+Arrow belong to the browser (Alt/Cmd+Left is Back).
        if (hasModifierKey(event)) return;
        // Prevent the arrow keys from also scrolling the page.
        event.preventDefault();
        if (activation === "manual") {
          focusTab(index);
        } else {
          selectTab(index);
        }
      },
    }}
    class:bx--tabs__nav={true}
    class:bx--tabs__nav--fade-start={type !== "container" && canScrollBackward}
    class:bx--tabs__nav--fade-end={type !== "container" && canScrollForward}
    on:scroll={updateOverflow}
  >
    <slot />
  </ul>
  {#if hasScrollButtons}
    {#if type === "container"}
      <div
        class:bx--tabs__overflow-indicator--right={true}
        class:bx--tab--overflow-nav-button--hidden={!canScrollForward}
      ></div>
    {/if}
    <button
      type="button"
      tabindex="-1"
      aria-hidden="true"
      class:bx--tab--overflow-nav-button={true}
      class:bx--tab--overflow-nav-button--next={true}
      class:bx--tab--overflow-nav-button--hidden={!canScrollForward}
      on:click={() => scrollByViewport(refTabList, 1)}
    >
      <ChevronRight />
    </button>
  {/if}
  {#if showList && $lazyTabsList}
    <div bind:this={refListButton} class:bx--tabs__list={true}>
      <svelte:component
        this={$lazyTabsList}
        tabs={listedTabs}
        selectedId={$selectedTab}
        {unsavedText}
        {pinnedText}
        size={resolvedSize}
        {listProps}
        hasFooter={!!$$slots.listFooter}
        on:select={({ detail }) => update(detail.selectedId)}
      >
        <svelte:fragment slot="footer" let:close>
          <slot name="listFooter" {close} />
        </svelte:fragment>
      </svelte:component>
    </div>
  {/if}
  {#if $$slots.actions}
    <div class:bx--tabs__actions={true}>
      <slot name="actions" />
    </div>
  {/if}
</div>
{#if $canMoveTabs && $lazyTabsReorder}
  <svelte:component
    this={$lazyTabsReorder}
    list={refTabList}
    tabs={movableTabs}
    {nameOf}
    text={withLocale(translateWithId, $localeContext.locale)}
    reveal={scrollTabIntoView}
    on:move
  />
{/if}
<slot name="content" />
