// @ts-check
import { tick } from "svelte";
import {
  createHeightMeasurer,
  VIRTUAL_INDEX_ATTRIBUTE,
} from "../utils/height-measurer.js";
import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
import { resolveSizeToken } from "../utils/size-token.js";
import { syncPinnedWindow } from "../utils/virtual-window.js";
import {
  getBoundedScrollTop,
  getMeasuredAverage,
  getMeasuredScrollCorrection,
  scrollHighlightedIntoView,
  scrollSelectedIntoView,
  virtualListState,
} from "../utils/virtualize.js";
import {
  fitTouchRow,
  getMenuItemHeight,
  getMenuMaxHeight,
} from "./list-box-utils.js";

/**
 * The windowing configuration once one has been resolved.
 * @typedef {import("../utils/virtualize.js").VirtualListConfig & Record<string, unknown>} ResolvedConfig
 */

/**
 * @typedef {import("./menu-window.js").MenuWindowState} MenuWindowState
 */

/** @type {Record<string, "xsmall" | "small" | "medium" | "large">} */
const SIZE_TOKENS = {
  xs: "xsmall",
  sm: "small",
  md: "medium",
  lg: "large",
  xl: "large",
};

/**
 * The consumer's `virtualize` prop with any `measured` key dropped, since
 * `wrapOptions` is the only thing that turns measuring on, and with the height
 * that CSS gives a row with a coarse pointer.
 *
 * @param {boolean | object | undefined} virtualizeProp
 * @returns {boolean | object | undefined}
 */
function readVirtualizeProp(virtualizeProp) {
  if (typeof virtualizeProp !== "object" || virtualizeProp === null) {
    return virtualizeProp;
  }

  const { measured, ...rest } =
    /** @type {{ measured?: unknown, itemHeight?: number }} */ (virtualizeProp);
  return rest.itemHeight
    ? { ...rest, itemHeight: fitTouchRow(rest.itemHeight) }
    : rest;
}

/**
 * Which options a listbox menu renders and where they sit. Wraps the offset
 * arithmetic in `virtualize.js` and the height observation in
 * `heightMeasurer.js`
 *
 * @param {Object} options
 * @param {() => HTMLElement | null | undefined} options.getContainer The menu's
 * scroll container, or nothing when the menu is closed. Nothing here acts
 * without one.
 * @param {(scrollTop: number) => void} options.onScrollTop The position the
 * container actually took, so the caller's mirror stays in step.
 * @param {(state: MenuWindowState) => void} [options.onState] Called when
 * measurement moves the state, resolved against the arguments `update` was last
 * given.
 */
export function createMenuWindow({ getContainer, onScrollTop, onState }) {
  /** @type {number[]} Per-option heights, by position, sparse. */
  let heights = [];
  /**
   * Height to assume for an unmeasured option: the average of the heights last
   * held.
   * @type {number | undefined}
   */
  let estimate;
  /**
   * The keys the held heights are indexed against, or the collection itself
   * when no key function was supplied.
   * @type {ArrayLike<unknown>}
   */
  let knownKeys = [];
  /** @type {ResolvedConfig | null} */
  let config = null;
  /** How many options the last `update` was given. */
  let itemCount = 0;
  /** Whether that update resolved to measured heights. */
  let measured = false;
  /**
   * Whether the list it resolved them for is also windowed. Every measured
   * scroll path gates on this: a list under the threshold is laid out by the
   * browser, so it has no place to hold and no request to satisfy.
   */
  let measuredWindow = false;
  /** Set while `resolve` runs, which the caller reads from the return value. */
  let updating = false;
  /**
   * The arguments `update` was last given, so measurement can resolve the state
   * again without asking the caller to re-supply them.
   * @type {Parameters<typeof update>[0] | null}
   */
  let prevOptions = null;
  /**
   * The height of an option under the menu's theme, read once for each menu
   * element, which is once for each time the menu opens.
   * @type {null | { container: HTMLElement | null, size: string, height: number }}
   */
  let row = null;
  /**
   * The outstanding request.
   * @type {null | {
   *   index: number,
   *   align: "top" | "nearest",
   *   scrollTop: number,
   *   heights: number[]
   * }}
   */
  let pending = null;
  /**
   * The position this last vouched for: written here, or read from a container
   * this left where it was. Anything else is the reader's.
   */
  let prevWrittenScrollTop = -1;
  /**
   * The scroll position the last `resolve` was given or `scrollTo` wrote, or
   * `null` after a reset, so the next one records a position without reading
   * a move into it.
   * @type {number | null}
   */
  let prevScrollTop = null;
  /** How far, and which way, the menu last scrolled. */
  let scrollDelta = 0;
  /**
   * The position to take once the heights just measured are in the DOM.
   * @type {number | null}
   */
  let held = null;

  const measurer = createHeightMeasurer({ onMeasure: handleMeasured });

  /** @param {"xs" | "sm" | "md" | "lg" | "xl"} [size] */
  function getRowHeight(size = "md") {
    const container = getContainer() ?? null;
    if (row?.container !== container || row.size !== size) {
      const height = fitTouchRow(
        resolveSizeToken(
          container,
          SIZE_TOKENS[size] ?? "medium",
          getMenuItemHeight(size),
        ),
      );
      row = { container, size, height };
    }
    return row.height;
  }

  /** Hand the caller a state resolved again, unless it is about to be told. */
  function notifyChange() {
    if (updating || !prevOptions) return;
    onState?.(resolve(prevOptions));
  }

  /**
   * Move the menu and read back what the container took.
   * @param {number} next
   */
  function scrollTo(next) {
    held = null;
    const container = getContainer();
    if (!container) return;
    container.scrollTop = next;
    prevWrittenScrollTop = container.scrollTop;
    syncPinnedWindow(container, prevWrittenScrollTop);
    // A position written here is not the reader moving, so it sets no lead.
    prevScrollTop = prevWrittenScrollTop;
    onScrollTop(prevWrittenScrollTop);
  }

  /**
   * Where the option at `index` has to sit for the requested alignment under
   * measured heights, or `null` when it is already close enough to leave alone.
   * @param {number} index
   * @param {"top" | "nearest"} align
   * @param {number} currentScrollTop
   * @param {ResolvedConfig} resolved
   * @returns {number | null}
   */
  function measuredPosition(index, align, currentScrollTop, resolved) {
    if (align === "top") {
      return getBoundedScrollTop({
        index,
        itemHeight: resolved.itemHeight,
        containerHeight: resolved.containerHeight,
        itemCount,
        heights,
      });
    }

    return scrollHighlightedIntoView({
      highlightedIndex: index,
      currentScrollTop,
      itemCount,
      itemHeight: resolved.itemHeight,
      containerHeight: resolved.containerHeight,
      overscan: resolved.overscan ?? 3,
      maxItems: resolved.maxItems,
      heights,
    });
  }

  /**
   * Place the option at `index` with the heights known so far.
   * @param {number} index
   * @param {"top" | "nearest"} align
   */
  function requestMeasured(index, align) {
    const container = getContainer();
    if (!measuredWindow || !config || !container) return;

    if (index < 0) {
      pending = null;
      scrollTo(0);
      return;
    }

    const next = measuredPosition(index, align, container.scrollTop, config);
    if (next === null) prevWrittenScrollTop = container.scrollTop;
    else scrollTo(next);
    pending = {
      index,
      align,
      scrollTop: next ?? container.scrollTop,
      heights,
    };
  }

  /**
   * Place the option at `index` by reading the DOM: the measured path for a
   * list that was never windowed.
   * @param {number} index
   * @param {"top" | "nearest"} align
   */
  function placeFromDom(index, align) {
    const container = getContainer();
    if (!container) return;

    if (index < 0) {
      scrollTo(0);
      return;
    }

    const option = container.querySelector(
      `[${VIRTUAL_INDEX_ATTRIBUTE}="${index}"]`,
    );
    if (!(option instanceof HTMLElement)) return;

    if (align === "top") {
      scrollTo(
        container.scrollTop +
          (option.getBoundingClientRect().top -
            container.getBoundingClientRect().top),
      );
      return;
    }

    const before = container.scrollTop;
    scrollIntoViewWithin(option);
    if (container.scrollTop !== before) scrollTo(container.scrollTop);
  }

  /**
   * Take the heights just measured and hold the reader's place against them.
   * @param {number[]} next
   * @param {number[]} previous
   */
  function handleMeasured(next, previous) {
    heights = next;
    notifyChange();

    if (next.length === 0) return;

    const container = getContainer();
    if (!measuredWindow || !config || !container) return;

    // Read where the reader left the menu before the correction below writes
    // to it. After that write, the position on the container is one this made,
    // and a scroll the reader had made would be indistinguishable from it.
    noteScroll(container.scrollTop);

    const correction = getMeasuredScrollCorrection({
      scrollTop: held ?? container.scrollTop,
      itemCount,
      itemHeight: config.itemHeight,
      containerHeight: config.containerHeight,
      heights: next,
      previousHeights: previous,
    });

    if (correction === 0) {
      settle();
      return;
    }

    const isWaiting = held !== null;
    held = Math.max(0, (held ?? container.scrollTop) + correction);
    prevScrollTop = held;
    onScrollTop(held);
    if (!isWaiting) tick().then(takeHeld);
  }

  /**
   * Take the held position. Before its new height is in the DOM, a menu near
   * its end would be cut to the old one.
   */
  function takeHeld() {
    if (held !== null) scrollTo(held);
    settle();
  }

  /**
   * Re-satisfy the outstanding request. Runs on every pass while one stands,
   * because measurement arrives in batches and each batch can move the option
   * out from under the last answer.
   */
  function settle() {
    const container = getContainer();
    if (!pending || !measuredWindow || !config || !container) return;

    // Read rather than wait: a scroll event and the measurer's own frame are
    // not ordered against each other.
    noteScroll(container.scrollTop);
    if (!pending) return;

    if (pending.heights !== heights) {
      const previousScrollTop = pending.scrollTop;
      const next = measuredPosition(
        pending.index,
        pending.align,
        container.scrollTop,
        config,
      );
      pending = { ...pending, scrollTop: next ?? previousScrollTop, heights };

      if (next !== null && next !== previousScrollTop) {
        scrollTo(next);
        return;
      }
    }

    const option = container.querySelector(
      `[${VIRTUAL_INDEX_ATTRIBUTE}="${pending.index}"]`,
    );
    if (!(option instanceof HTMLElement)) return;

    scrollIntoViewWithin(option);
    scrollTo(container.scrollTop);
  }

  /**
   * Note the collection the menu renders, forgetting the measurements when it
   * holds other options than the ones they describe. `getKey` is for a consumer
   * whose option objects are rebuilt as well, such as a checkbox toggle
   * replacing the toggled item, where what stays put is an id.
   *
   * @param {ArrayLike<Record<string, unknown>>} items
   * @param {((item: Record<string, unknown>, index: number) => unknown) | undefined} getKey
   */
  function noteCollection(items, getKey) {
    if (isSameCollection(items, getKey)) return;
    knownKeys = getKey ? Array.from(items, getKey) : items;
    reset();
  }

  /**
   * Whether the keys held still describe the options the menu renders, asked
   * without materialising a key per option: `update` runs on every scroll
   * event, and a long list would allocate an array per event to learn nothing.
   *
   * @param {ArrayLike<Record<string, unknown>>} items
   * @param {((item: Record<string, unknown>, index: number) => unknown) | undefined} getKey
   * @returns {boolean}
   */
  function isSameCollection(items, getKey) {
    if (knownKeys === items) return true;
    if (knownKeys.length !== items.length) return false;

    for (let index = 0; index < items.length; index++) {
      const key = getKey ? getKey(items[index], index) : items[index];
      if (knownKeys[index] !== key) return false;
    }

    return true;
  }

  /**
   * Resolve the window for the options the menu is about to render.
   *
   * @param {Object} options
   * @param {ReadonlyArray<Record<string, unknown>>} options.items The collection the menu renders, filtered
   * where there is a filter, since its positions are what heights and offsets
   * are indexed against.
   * @param {(item: Record<string, unknown>, index: number) => unknown} [options.getKey] What
   * identifies an option across a rebuild of `items`. Defaults to the option
   * itself; only called while heights are being measured.
   * @param {boolean} options.shouldVirtualize The threshold gate, from
   * `shouldVirtualizeMenu`. The caller resolves it, needing the answer before
   * it can work out `items`.
   * @param {boolean | object | undefined} options.virtualize The consumer's
   * `virtualize` prop.
   * @param {boolean} [options.wrapOptions] The consumer's `wrapOptions` prop.
   * Wrapping makes options unequal in height, so it is what turns measuring on.
   * @param {"xs" | "sm" | "md" | "lg" | "xl"} [options.size]
   * @param {boolean} [options.fluid] Whether menu items render at the fluid
   * height.
   * @param {boolean} [options.twoLine] Whether the options have two lines.
   * @param {number} options.scrollTop The menu's current scroll position.
   * @param {number} [options.containerHeight] The viewport height in pixels
   * when the consumer's `maxHeight` sets it. A `containerHeight` on
   * `virtualize` still wins.
   * @returns {import("./menu-window.js").MenuWindowState}
   */
  function update(options) {
    prevOptions = options;
    return resolve(options);
  }

  /**
   * Resolve the state for one set of arguments. Split from `update` so
   * measurement can re-run it against the arguments already held.
   * @param {Parameters<typeof update>[0]} options
   */
  function resolve({
    items,
    getKey,
    shouldVirtualize,
    virtualize: virtualizeProp,
    wrapOptions = false,
    size = "md",
    fluid = false,
    twoLine = false,
    scrollTop,
    containerHeight = undefined,
  }) {
    updating = true;
    try {
      if (shouldVirtualize && wrapOptions) noteCollection(items, getKey);

      if (prevScrollTop !== null && scrollTop !== prevScrollTop) {
        scrollDelta = scrollTop - prevScrollTop;
      }
      prevScrollTop = scrollTop;

      const state = virtualListState({
        items,
        scrollTop,
        shouldVirtualize,
        virtualize: readVirtualizeProp(virtualizeProp),
        defaults: {
          itemHeight:
            shouldVirtualize && !fluid && !twoLine
              ? getRowHeight(size)
              : getMenuItemHeight(size, { fluid, twoLine }),
          measured: wrapOptions,
          ...(containerHeight && containerHeight > 0
            ? { containerHeight }
            : {}),
        },
        heights,
        estimate,
        scrollDelta,
      });

      config = state.config;
      itemCount = items.length;
      measured = Boolean(config?.measured);
      measuredWindow = measured && Boolean(state.data?.isVirtualized);

      return {
        itemsToRender: state.itemsToRender,
        isVirtualized: Boolean(state.data?.isVirtualized),
        startIndex: state.data?.startIndex ?? 0,
        offsetY: state.data?.offsetY ?? 0,
        totalHeight: state.data?.totalHeight ?? 0,
        menuMaxHeight: config
          ? `${config.containerHeight}px`
          : getMenuMaxHeight(size, { twoLine }),
        isWindowed: Boolean(config),
        isMeasured: measured,
        isPinned:
          Boolean(config?.optimizeFastScroll) &&
          Boolean(state.data?.isVirtualized),
      };
    } finally {
      updating = false;
    }
  }

  /**
   * Bring the option at `index` into view.
   *
   * @param {number} index
   * @param {"top" | "nearest"} align
   */
  function scrollIntoView(index, align) {
    if (!config) return;

    if (measured) {
      if (measuredWindow) {
        requestMeasured(index, align);
        return;
      }

      pending = null;
      placeFromDom(index, align);
      return;
    }

    const container = getContainer();
    if (!container) return;

    if (align === "top") {
      scrollTo(
        scrollSelectedIntoView({
          selectedIndex: index,
          itemCount,
          itemHeight: config.itemHeight,
          containerHeight: config.containerHeight,
        }),
      );
      return;
    }

    if (index < 0) return;

    const next = scrollHighlightedIntoView({
      highlightedIndex: index,
      currentScrollTop: container.scrollTop,
      itemCount,
      itemHeight: config.itemHeight,
      containerHeight: config.containerHeight,
      overscan: config.overscan ?? 3,
      maxItems: config.maxItems,
    });

    if (next !== null) scrollTo(next);
  }

  /**
   * Reconcile height observation against the options the menu now renders, and
   * re-satisfy any outstanding scroll request..
   *
   * @returns {void | Promise<void>}
   */
  function sync() {
    // The menu has opened. Its own theme can differ from the page's.
    const before = row;
    if (before && getRowHeight(prevOptions?.size) !== before.height) {
      notifyChange();
    }
    if (measured) return tick().then(syncMeasurement);
    syncMeasurement();
  }

  /**
   * Reconcile measurement against the options now rendered, then re-satisfy any
   * outstanding request.
   */
  function syncMeasurement() {
    measurer.sync(measuredWindow ? getContainer() : null);
    settle();
  }

  /**
   * Note where the menu is scrolled to. A position other than the one last
   * written here is the reader's, and the reader's intent is more recent than
   * an outstanding request, so it supersedes one.
   *
   * Called from the scroll handler, and called directly by the paths that read
   * the container themselves, where waiting for the event would be too late.
   *
   * @param {number} scrollTop
   */
  function noteScroll(scrollTop) {
    if (Math.abs(scrollTop - prevWrittenScrollTop) > 1) {
      pending = null;
    }
  }

  /**
   * Forget the measurements and any outstanding request, keeping the estimate
   * they averaged to. Called on close, and by `noteCollection` when the
   * collection comes to hold other options.
   */
  function reset() {
    pending = null;
    held = null;
    prevScrollTop = null;
    scrollDelta = 0;

    const average = getMeasuredAverage(heights);
    if (average !== null && average !== estimate) {
      estimate = average;
      notifyChange();
    }

    measurer.clear();
  }

  /** Stop observing for good. */
  function destroy() {
    pending = null;
    held = null;
    measurer.disconnect();
  }

  return {
    update,
    scrollIntoView,
    sync,
    noteScroll,
    reset,
    destroy,
  };
}

/**
 * The state a window resolves for a menu that doesn't virtualize: every
 * option, under the size's maximum height. A listbox renders this until
 * its menu first virtualizes, so one that never does creates no window.
 *
 * @param {ReadonlyArray<Record<string, unknown>>} items
 * @param {"xs" | "sm" | "md" | "lg" | "xl"} [size]
 * @param {boolean} [twoLine] Whether the options have two lines.
 * @returns {import("./menu-window.js").MenuWindowState}
 */
export function unwindowedMenuState(items, size = "md", twoLine = false) {
  return {
    itemsToRender: /** @type {Record<string, unknown>[]} */ (items),
    isVirtualized: false,
    startIndex: 0,
    offsetY: 0,
    totalHeight: 0,
    menuMaxHeight: getMenuMaxHeight(size, { twoLine }),
    isWindowed: false,
    isMeasured: false,
    isPinned: false,
  };
}

/**
 * Call from `afterUpdate`. Schedules (via `tick`) a scroll of the newly
 * highlighted option into view.
 *
 * @param {Object} options
 * @param {boolean} options.open
 * @param {boolean} options.shouldVirtualize
 * @param {number} options.highlightedIndex
 * @param {number} options.prevHighlightedIndex
 * @param {HTMLElement | null | undefined} options.listRef
 * @param {ReturnType<typeof createMenuWindow> | null} options.menuWindow
 * Only read while `shouldVirtualize` holds.
 * @returns {number} The value to store as `prevHighlightedIndex`.
 */
export function scheduleHighlightScroll({
  open,
  shouldVirtualize,
  highlightedIndex,
  prevHighlightedIndex,
  listRef,
  menuWindow,
}) {
  if (!(
    open &&
    shouldVirtualize &&
    highlightedIndex !== prevHighlightedIndex &&
    highlightedIndex >= 0 &&
    listRef
  )) {
    return prevHighlightedIndex;
  }

  tick().then(() => menuWindow?.scrollIntoView(highlightedIndex, "nearest"));

  return highlightedIndex;
}
