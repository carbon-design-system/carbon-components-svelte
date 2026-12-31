<script>
  /**
   * @template {Record<string, unknown>} [Item=Record<string, unknown>]
   */

  /**
   * @restProps {div}
   * @slot {{ item: Item; index: number; }}
   */

  /**
   * Dispatched when the list is scrolled near the bottom (load-more signal).
   * Not the browser's native `scrollend` (scroll stopped).
   * @event {{ scrollTop: number; scrollHeight: number; clientHeight: number }} scrollend
   */

  /**
   * @typedef {object} ScrollToIndexOptions
   * @property {"start" | "center" | "end" | "nearest"} [block] - Where the item ends up in the viewport. `"nearest"` scrolls no further than it has to, and not at all when the item is in view (default: "nearest")
   * @property {number} [offset] - With `block: "start"`, how far below the top of the viewport the item goes, in pixels (default: 0)
   */

  /**
   * Specify the items to render.
   * A browser scrolls only so far, about 17.9 million pixels in Firefox and
   * 33.5 million in Chrome and Safari. A longer list ends at the last item
   * that fits, so page or filter a list that large.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /**
   * Specify the height of each item in pixels.
   * When `measured` is `true`, this is only the estimate for items not yet measured.
   */
  export let itemHeight = 40;

  /**
   * Specify the height of the scrollable viewport in pixels.
   * When `scrollElement` is set, match this to that element's visible height.
   */
  export let containerHeight = 300;

  /**
   * Set to `true` to make the list as tall as its parent, or as
   * `scrollElement` when set, and to follow it when it resizes.
   * The parent needs a height of its own. In one without, the list is
   * `containerHeight` tall.
   */
  export let fill = false;

  /**
   * Set to `true` to start at the end of the list and stay there while items
   * are added, such as in a log. It stops when the reader scrolls up, and
   * starts again when they scroll back to the end. What they read then stays
   * in place, also when the oldest items are dropped from the start.
   */
  export let followEnd = false;

  /**
   * With `followEnd`, whether the list stays at its end. Set it to `false` to
   * hold the list where it is, and to `true` to go to the end.
   * @bindable writable
   */
  export let following = true;

  /**
   * Whether the end of the list is in view.
   * @bindable readonly
   */
  export let atEnd = true;

  /**
   * Name the self-scrolling list and make it a keyboard-focusable region.
   * Omit this when the rows themselves provide keyboard focus.
   * `aria-label` or `aria-labelledby` can be supplied instead.
   * @type {string | undefined}
   */
  export let labelText = undefined;

  /** Specify the number of items to render above and below the viewport */
  export let overscan = 3;

  /**
   * Specify the minimum number of items before windowing activates.
   * Below it, every item renders.
   */
  export let threshold = 0;

  /**
   * Set to `true` to measure each rendered item with `ResizeObserver`
   * instead of assuming every item is `itemHeight` tall.
   */
  export let measured = false;

  /** @type {(_item: unknown, index: number) => number} */
  function defaultGetKey(_item, index) {
    return index;
  }

  /**
   * Specify the key for each item.
   * Defaults to the item's index, which is only stable when items are appended.
   * @type {(item: Item, index: number) => string | number}
   */
  export let getKey = defaultGetKey;

  /**
   * Set to `true` to keep the rendered items in view during very fast
   * scrolling, such as a scrollbar drag, instead of showing blank space until
   * new items render.
   * The items then follow the scroll a frame behind, and pause while the main
   * thread is busy.
   * Ignored when `scrollElement` is set.
   */
  export let optimizeFastScroll = false;

  /**
   * Specify an ancestor element that scrolls the list, such as the
   * `scrollElementRef` of a `ScrollGradient`.
   * When set, the list does not scroll itself.
   * @type {null | HTMLElement}
   */
  export let scrollElement = null;

  /**
   * Specify a tag to render items straight into the parent element,
   * such as the list of a `ContainedList`, without a container of their own.
   * Two elements of this tag above and below the items hold the scroll height,
   * so use one the parent accepts as a child, like `"li"` inside a list.
   * Requires `scrollElement`. Each item must render exactly one element.
   * Rest props have no element to land on, so they are dropped.
   * @type {undefined | keyof HTMLElementTagNameMap}
   */
  export let spacerTag = undefined;

  /**
   * Specify the total number of items when `items` holds only part of the
   * list, such as the pages loaded so far. Assistive technology reads it as
   * `aria-setsize` ("3 of 9,433"). Use `-1` when the total is not known.
   * Defaults to the number of `items`.
   * Applies only with `spacerTag`, where the rows are stamped.
   * @type {undefined | number}
   */
  export let totalItems = undefined;

  /**
   * Obtain a reference to the list container element.
   * `null` when `spacerTag` is set.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * Scroll to the item at `index`. Resolves once the item is rendered.
   * It doesn't move the focus.
   * @type {(index: number, options?: ScrollToIndexOptions) => Promise<void>}
   * @example
   * ```svelte
   * <VirtualList bind:this={list} {items} let:item>{item.name}</VirtualList>
   * <button on:click={() => list.scrollToIndex(499, { block: "center" })}>
   *   Go to item 500
   * </button>
   * ```
   */
  export async function scrollToIndex(index, options = {}) {
    const { block = "nearest", offset = 0 } = options;
    // `items` set just before the call arrive with the next update.
    await tick();
    if (items.length === 0) return;
    const bounded = Math.max(0, Math.min(index, items.length - 1));
    goal = { index: bounded, item: items[bounded], block, offset };
    placeGoal();
    following = isNearEnd();
    await tick();
  }

  import { afterUpdate, createEventDispatcher, onMount, tick } from "svelte";
  import {
    createHeightMeasurer,
    VIRTUAL_INDEX_ATTRIBUTE,
  } from "../utils/height-measurer.js";
  import { createScrollEndTracker } from "../utils/is-scroll-near-end.js";
  import { getMaxScrollHeight } from "../utils/max-scroll-height.js";
  import { noop } from "../utils/noop.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { syncPinnedWindow } from "../utils/virtual-window.js";
  import {
    getDropScrollCorrection,
    getItemScrollTop,
    getMeasuredScrollCorrection,
    virtualize,
  } from "../utils/virtualize.js";
  import VirtualWindow from "./VirtualWindow.svelte";

  $: name = $$restProps["aria-label"] ?? labelText;
  $: namedScroller =
    !scrollElement &&
    Boolean(name?.trim() || $$restProps["aria-labelledby"]?.trim()) &&
    ($$restProps.role == null || $$restProps.role === "region");

  const dispatch = createEventDispatcher();
  const scrollEndTracker = createScrollEndTracker();
  // A scroll area can be only so tall: Firefox lays out about 17.9 million
  // pixels and drops a taller one, so the list would stop scrolling.
  const maxHeight = getMaxScrollHeight();

  let scrollTop = 0;
  /** How far, and which way, the last scroll moved. */
  let scrollDelta = 0;
  /** @type {number[]} */
  let heights = [];
  let detachScrollElement = noop;
  /** @type {null | HTMLElement} */
  let startSpacer = null;
  /** @type {null | HTMLElement} */
  let endSpacer = null;

  /** How far from the end, in pixels, still counts as there. */
  const NEAR_END = 4;
  /** The frames in which measuring can still move an item scrolled to. */
  const SETTLE_FRAMES = 4;

  /**
   * The element `fill` measures, its height, and whether the parent has a
   * height to fill.
   * @type {null | HTMLElement}
   */
  let filled = null;
  let fillHeight = 0;
  let bounded = true;
  let stopFill = noop;

  let prevFollowEnd = followEnd;

  /**
   * The item last scrolled to, while the rows around it are measured.
   * @type {null | { index: number; item: Item; block: "start" | "center" | "end" | "nearest"; offset: number }}
   */
  let goal = null;
  let goalFrame = 0;

  $: viewportHeight = fill && fillHeight > 0 ? fillHeight : containerHeight;

  /**
   * Roles that take `aria-posinset` and `aria-setsize`, so assistive
   * technology announces an item's place in the full list, not the window.
   */
  const POSITIONED_ITEM = "li, [role=listitem], [role=option], [role=article]";

  /**
   * Keep the rows the reader is looking at where they are when measuring
   * moves the rows above them: a row measured taller than its estimate pushes
   * every row below it down, so the scroll position moves by as much.
   *
   * @param {number[]} nextHeights
   * @param {number[]} previousHeights
   */
  function handleMeasure(nextHeights, previousHeights) {
    heights = nextHeights;

    const target = scrollElement ?? ref;
    if (!target) return;

    if (goal) {
      placeGoal();
      // Again with the new height in the DOM, which can cut the position.
      tick().then(placeGoal);
      return;
    }

    const correction = getMeasuredScrollCorrection({
      scrollTop: readScrollTop(target),
      itemCount: items.length,
      itemHeight,
      containerHeight: viewportHeight,
      heights: nextHeights,
      previousHeights,
    });
    if (correction === 0) return;

    moveAfterRender(target, correction);
  }

  /**
   * Scroll by `delta` from where the list is now, once its new height is in
   * the DOM and before the next paint. Until then, the browser cuts the
   * position to the old height, and after it, to a shorter new one.
   * @param {HTMLElement} target The element that scrolls the list.
   * @param {number} delta
   */
  async function moveAfterRender(target, delta) {
    const top = target.scrollTop + delta + cutPixels;
    scrollTop = Math.max(0, readScrollTop(target) + delta);
    await tick();
    moveTo(target, top);
    cutPixels = top > 0 ? top - target.scrollTop : 0;
  }

  /**
   * @param {HTMLElement} target The element that scrolls the list.
   * @param {number} top
   */
  function moveTo(target, top) {
    target.scrollTop = Math.max(0, top);
    // A position written here is not the reader moving, so it sets no lead.
    scrollDelta = 0;
    scrollTop = readScrollTop(target);
    syncPinnedWindow(target, target.scrollTop);
  }

  /**
   * Bring the goal into view. A measured list places it from estimates, and
   * again as the rows around it are measured.
   */
  function placeGoal() {
    cancelAnimationFrame(goalFrame);
    const target = scrollElement ?? ref;
    if (!goal || !target) return;
    // The list was replaced, so the index is another item's.
    if (items[goal.index] !== goal.item) {
      goal = null;
      return;
    }

    const current = readScrollTop(target);
    const top = getItemScrollTop({
      index: goal.index,
      block: goal.block,
      currentScrollTop: current,
      itemCount: items.length,
      itemHeight,
      containerHeight: viewportHeight,
      heights: measured ? heights : undefined,
      offset: goal.offset,
    });
    if (Math.abs(top - current) >= 1) {
      moveTo(target, target.scrollTop + top - current);
    } else {
      // The browser may have cut the position to a shorter list.
      scrollTop = current;
    }
    if (!isNearEnd()) following = false;

    if (!measured) {
      goal = null;
      return;
    }
    let frames = SETTLE_FRAMES;
    const settle = () => {
      if (--frames > 0) goalFrame = requestAnimationFrame(settle);
      else goal = null;
    };
    goalFrame = requestAnimationFrame(settle);
  }

  function isNearEnd() {
    return scrollTop + viewportHeight >= virtualData.totalHeight - NEAR_END;
  }

  /**
   * Stay at the end. The arguments are what moves it, so the `$:` below runs
   * again when one of them changes.
   * @param {number} totalHeight
   * @param {number} height
   */
  function queueEnd(totalHeight, height) {
    // Once the rows are in the DOM: before, there is less to scroll.
    tick().then(() => {
      const target = scrollElement ?? ref;
      if (!target || !followEnd || !following) return;
      goal = null;
      if (target === ref) {
        if (target.scrollTop + target.clientHeight < target.scrollHeight) {
          moveTo(target, target.scrollHeight);
        }
        return;
      }
      const end = Math.max(0, totalHeight - height);
      const offset = end - readScrollTop(target);
      if (Math.abs(offset) < 1) return;
      // Safari cuts a position to whole pixels, which stops short of the end.
      moveTo(target, Math.ceil(target.scrollTop + offset));
    });
  }

  function measureFill() {
    if (!filled) return;
    // Hidden, such as in a closed tab. It is measured when it shows.
    if (filled.getClientRects().length === 0) return;
    if (!bounded && ref) {
      // The parent can get a height later, such as from a breakpoint up.
      // eslint-disable svelte/no-dom-manipulating -- set back in the same pass
      ref.classList.add("bx--virtual-list--fill");
      ref.style.height = "100%";
      const height = ref.clientHeight;
      ref.classList.remove("bx--virtual-list--fill");
      ref.style.height = `${containerHeight}px`;
      // eslint-enable svelte/no-dom-manipulating
      if (height > 0) {
        fillHeight = height;
        bounded = true;
      }
      return;
    }
    if (filled.clientHeight > 0) {
      fillHeight = filled.clientHeight;
      return;
    }
    const parent = ref?.parentElement;
    if (filled !== ref || !parent) return;
    // `contain: size` leaves the list without a height in a parent that has
    // none of its own, rather than as tall as all of its items. Such a parent
    // grows with the list, and one that is closed to nothing doesn't.
    const before = parent.clientHeight;
    // eslint-disable-next-line svelte/no-dom-manipulating -- set back or kept by `bounded`
    ref.style.height = `${containerHeight}px`;
    if (parent.clientHeight > before) bounded = false;
    // eslint-disable-next-line svelte/no-dom-manipulating -- as above
    else ref.style.height = "100%";
  }

  /** @param {null | HTMLElement} element */
  function observeFill(element) {
    stopFill();
    stopFill = noop;
    filled = element;
    fillHeight = 0;
    bounded = true;
    if (!element) return;
    measureFill();
    watchFill();
  }

  function watchFill() {
    if (!filled || typeof ResizeObserver === "undefined") return;
    const parent = filled === ref ? filled.parentElement : null;
    const stopList = observeResize(filled, handleFillResize);
    const stopParent = parent
      ? observeResize(parent, handleFillResize)
      : undefined;
    stopFill = () => {
      stopList();
      stopParent?.();
    };
  }

  function handleFillResize() {
    const wasBounded = bounded;
    measureFill();
    if (bounded === wasBounded) return;
    // The list gets another height in this same frame, which the browser
    // reports as a ResizeObserver loop if it is still observed.
    stopFill();
    const frame = requestAnimationFrame(watchFill);
    stopFill = () => cancelAnimationFrame(frame);
  }

  // Rows in a parent list sit straight in its flow, where a margin such as
  // ContainedList's 1px overlap changes how far each row advances. Read once:
  // the measurer is created with the component.
  const heightMeasurer = createHeightMeasurer({
    onMeasure: handleMeasure,
    includeMargins: Boolean(spacerTag),
  });

  /** @type {ReadonlyArray<Item>} */
  let knownItems = items;

  /**
   * The part of a pixel the browser cut from the last position set to hold
   * the rows in place. Without it, a log read for minutes would drift.
   */
  let cutPixels = 0;

  /**
   * How many of the oldest items are gone from a list that keeps its newest.
   * @param {ReadonlyArray<Item>} prev
   * @param {ReadonlyArray<Item>} next
   */
  function countDropped(prev, next) {
    if (!followEnd || next === prev || next.length === 0) return 0;
    const dropped = prev.indexOf(next[0]);
    const last = prev.length - 1;
    return dropped > 0 && next[last - dropped] === prev[last] ? dropped : 0;
  }

  /**
   * @param {ReadonlyArray<Item>} prev
   * @param {ReadonlyArray<Item>} next
   * @param {number} dropped
   */
  function shiftItems(prev, next, dropped) {
    const previousHeights = heights;
    if (measured) heights = heightMeasurer.shift(dropped);
    if (goal) goal = { ...goal, index: goal.index - dropped };
    if (following) {
      // The window keeps its place, so no later update measures its new rows
      // when `afterUpdate` ran before they were in the DOM.
      tick().then(() => {
        if (measured && !spacerTag) heightMeasurer.sync(ref);
      });
      return;
    }

    const correction = getDropScrollCorrection({
      scrollTop,
      dropped,
      previousCount: prev.length,
      itemCount: next.length,
      itemHeight,
      previousHeights: measured ? previousHeights : undefined,
      heights: measured ? heights : undefined,
    });
    const target = scrollElement ?? ref;
    if (!target) return;
    moveAfterRender(target, correction);
  }

  /**
   * Forget the measured heights when `items` holds other items than the ones
   * they describe. Heights are indexed by item, so they stay right when items
   * are appended (load-more), but not when the list is replaced.
   * @param {ReadonlyArray<Item>} next
   */
  function noteItems(next) {
    const prev = knownItems;
    knownItems = next;
    if (next === prev) return;
    const dropped = countDropped(prev, next);
    if (
      next.length >= prev.length - dropped &&
      prev.every((item, i) => i < dropped || next[i - dropped] === item)
    ) {
      if (dropped > 0) shiftItems(prev, next, dropped);
      return;
    }
    heightMeasurer.clear();
  }

  $: if (measured) noteItems(items);
  // Unmeasured, the list reads no heights. Drop any it kept, and follow
  // `items` without comparing. Holding the old list keeps it alive: a log
  // that drops its oldest lines would keep every item of its first array.
  // Kept heights would outlive a list replaced while unmeasured, and apply
  // to the new items once `measured` is set again. `clear` is cheap when
  // there are none.
  $: if (!measured) {
    const dropped = countDropped(knownItems, items);
    if (dropped > 0) shiftItems(knownItems, items, dropped);
    knownItems = items;
    heightMeasurer.clear();
  }

  $: scrollEndTracker.noteItemCount(items.length);

  $: virtualData = virtualize({
    items,
    itemHeight,
    containerHeight: viewportHeight,
    scrollTop,
    overscan,
    threshold,
    measured,
    heights: measured ? heights : undefined,
    scrollDelta,
    maxHeight,
  });

  $: if (followEnd !== prevFollowEnd) {
    prevFollowEnd = followEnd;
    following = true;
  }
  $: if (followEnd && following) {
    queueEnd(virtualData.totalHeight, viewportHeight);
  }
  $: atEnd =
    (followEnd && following) ||
    scrollTop + viewportHeight >= virtualData.totalHeight - NEAR_END;

  $: pinned = optimizeFastScroll && !scrollElement && virtualData.isVirtualized;

  /**
   * How far the list's top has scrolled past the top of its scroller.
   *
   * @param {HTMLElement} target The element that scrolls the list.
   * @returns {number}
   */
  function readScrollTop(target) {
    // An outer scroller can hold content above the list, so measure how far
    // the list's top has scrolled past the scroller's inner top edge.
    const listTop = spacerTag ? startSpacer : ref;
    return target === listTop || !listTop
      ? target.scrollTop
      : target.getBoundingClientRect().top +
          target.clientTop -
          listTop.getBoundingClientRect().top;
  }

  /** @param {HTMLElement} target The element that scrolls the list. */
  function syncScrollTop(target) {
    const nextScrollTop = readScrollTop(target);
    scrollDelta = nextScrollTop - scrollTop;
    scrollTop = nextScrollTop;
  }

  /** @param {Event} event */
  function handleScroll(event) {
    const target = /** @type {HTMLElement} */ (event.currentTarget);

    const previousTop = scrollTop;
    syncScrollTop(target);
    // Positions written by the list are known already, so this is the reader.
    if (scrollTop !== previousTop) {
      goal = null;
      cutPixels = 0;
      if (isNearEnd()) following = true;
      else if (scrollTop < previousTop) following = false;
    }

    const detail = scrollEndTracker.observe({
      scrollTop: target.scrollTop,
      scrollHeight: target.scrollHeight,
      clientHeight: target.clientHeight,
      itemCount: items.length,
    });
    if (detail) dispatch("scrollend", detail);
  }

  /** @param {null | HTMLElement} element */
  function attachScrollElement(element) {
    detachScrollElement();
    detachScrollElement = noop;
    if (!element) return;

    element.addEventListener("scroll", handleScroll, { passive: true });
    detachScrollElement = () => {
      element.removeEventListener("scroll", handleScroll);
    };

    // The scroller may already be scrolled, which fires no event to catch up
    // with. Wait for the list to render, since its position is what counts.
    tick().then(() => {
      if (scrollElement === element) syncScrollTop(element);
    });
  }

  $: attachScrollElement(scrollElement);

  /**
   * The elements after the start spacer, one per rendered item. Without a
   * container, they are the only handle on the rows.
   * @returns {Element[]} The rows, or none if they do not match the window.
   */
  function getSpacedRows() {
    /** @type {Element[]} */
    const rows = [];
    let node = startSpacer?.nextElementSibling;
    while (
      node &&
      node !== endSpacer &&
      rows.length < virtualData.visibleItems.length
    ) {
      rows.push(node);
      node = node.nextElementSibling;
    }
    if (rows.length !== virtualData.visibleItems.length) return [];
    // The end spacer, when rendered, must follow the last row directly.
    if (endSpacer && node !== endSpacer) return [];
    return rows;
  }

  /**
   * @param {Element} element
   * @param {string} name
   * @param {string} value
   */
  function setAttributeIfChanged(element, name, value) {
    if (element.getAttribute(name) !== value) {
      element.setAttribute(name, value);
    }
  }

  /**
   * Stamp each spaced row with its index in `items`. The rows belong to the
   * slot, so they cannot carry these through markup as wrapped rows do.
   * @returns {Element[]} The rows, or none if they do not match the window.
   */
  function stampSpacedRows() {
    const rows = getSpacedRows();
    const setsize = String(totalItems ?? items.length);

    // Most updates leave the window in place, so skip writes that would not
    // change anything.
    rows.forEach((row, offset) => {
      const index = virtualData.startIndex + offset;
      if (measured) {
        setAttributeIfChanged(row, VIRTUAL_INDEX_ATTRIBUTE, String(index));
      }
      if (row.matches(POSITIONED_ITEM)) {
        setAttributeIfChanged(row, "aria-posinset", String(index + 1));
        setAttributeIfChanged(row, "aria-setsize", setsize);
      }
    });

    return rows;
  }

  // The measurer observes the rows in the committed DOM, so it syncs after
  // every update that can move the window, as `menu-window.js` does.
  afterUpdate(() => {
    // Not in a `$:`, where Svelte 4 drops a height set while others run.
    const fillTarget = fill ? (scrollElement ?? ref) : null;
    if (fillTarget !== filled) observeFill(fillTarget);

    if (spacerTag) {
      // Under Svelte 5, `afterUpdate` can run before the each block below
      // patches the rows, so wait for the flush to finish.
      tick().then(() => {
        if (!startSpacer?.isConnected) return;
        const rows = stampSpacedRows();
        heightMeasurer.sync(measured ? rows : null);
      });
      return;
    }

    heightMeasurer.sync(measured ? ref : null);
  });

  onMount(() => {
    return () => {
      detachScrollElement();
      stopFill();
      cancelAnimationFrame(goalFrame);
      heightMeasurer.disconnect();
    };
  });
</script>

{#if spacerTag}
  <!-- A block spacer is not a list item: no marker, no counter step. -->
  <svelte:element
    this={spacerTag}
    bind:this={startSpacer}
    aria-hidden="true"
    style:display={spacerTag === "li" ? "block" : undefined}
    style:height="{virtualData.offsetY}px"
  />
  {#each virtualData.visibleItems as item, index (getKey(item, virtualData.startIndex + index))}
    <slot {item} index={virtualData.startIndex + index} />
  {/each}
  <!-- Rendered only when items follow the window, so the true last item
    still matches `:last-of-type`, as list styles such as separators expect. -->
  {#if virtualData.totalHeight > virtualData.endOffsetY}
    <svelte:element
      this={spacerTag}
      bind:this={endSpacer}
      aria-hidden="true"
      style:display={spacerTag === "li" ? "block" : undefined}
      style:height="{virtualData.totalHeight - virtualData.endOffsetY}px"
    />
  {/if}
{:else}
  <!-- svelte-ignore a11y-no-noninteractive-tabindex (A named scroll region needs keyboard access.) -->
  <div
    bind:this={ref}
    class:bx--virtual-list={true}
    class:bx--virtual-list--fill={fill && !scrollElement && bounded}
    role={namedScroller ? "region" : undefined}
    aria-label={!scrollElement &&
    !$$restProps["aria-labelledby"] &&
    labelText?.trim()
      ? labelText
      : undefined}
    tabindex={namedScroller ? 0 : undefined}
    {...$$restProps}
    style:height={scrollElement
      ? undefined
      : fill && bounded
        ? "100%"
        : `${containerHeight}px`}
    on:scroll={handleScroll}
  >
    <VirtualWindow
      totalHeight={virtualData.totalHeight}
      offsetY={virtualData.offsetY}
      {scrollTop}
      {pinned}
      {measured}
    >
      {#each virtualData.visibleItems as item, index (getKey(item, virtualData.startIndex + index))}
        <div
          data-virtual-index={measured
            ? virtualData.startIndex + index
            : undefined}
        >
          <slot {item} index={virtualData.startIndex + index} />
        </div>
      {/each}
    </VirtualWindow>
  </div>
{/if}
