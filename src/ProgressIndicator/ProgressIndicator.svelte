<script>
  /**
   * @restProps {ul}
   */

  /**
   * Specify the current step index.
   * Ignored when `selectedId` is set.
   * @bindable writable
   */
  export let currentIndex = 0;

  /**
   * Specify the current step by id.
   * When set, takes precedence over `currentIndex` and stays on the same
   * logical step as steps are added or removed. Pair with a stable `id` on
   * each `ProgressStep`.
   * @bindable writable
   * @type {string | undefined}
   */
  export let selectedId = undefined;

  /** Set to `true` to use the vertical variant */
  export let vertical = false;

  /** Set to `true` to specify whether the progress steps should be split equally in size in the div */
  export let spaceEqually = false;

  /**
   * Set to `true` for steps that are part of a page's frame, like a toolbar:
   * each step is a cell, with a line between two. A click opens a step that
   * has started, and doesn't change the current one; see `shownId`.
   * The row scrolls when the steps don't fit. `spaceEqually` has no effect.
   */
  export let flush = false;

  /**
   * Specify the size of `flush` steps: 64px with the secondary label below
   * the label, or 32px with it at the end of the line. Vertical steps are
   * 48px or 32px.
   * @type {"sm" | "xl"}
   */
  export let size = "xl";

  /**
   * Specify the `id` of the `flush` step that is open, to show an earlier
   * step while the current one goes on. By default, the current step is open.
   * @bindable writable
   * @type {string | undefined}
   */
  export let shownId = undefined;

  /** Set to `true` to prevent `currentIndex` and `shownId` from updating */
  export let preventChangeOnClick = false;

  /**
   * Specify the assistive text appended to a complete or invalid step's name.
   * @type {(status: "complete" | "invalid") => string}
   */
  export let statusText = function statusText(status) {
    return status;
  };

  import {
    afterUpdate,
    createEventDispatcher,
    onMount,
    setContext,
  } from "svelte";
  import { derived, writable } from "svelte/store";
  import { batchStoreUpdates } from "../utils/batch-store-updates.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { scrollIntoViewX } from "../utils/horizontal-scroll.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { keyBy } from "../utils/key-by.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { noop } from "../utils/noop.js";
  import { observeDomOrder } from "../utils/observe-dom-order.js";
  import { resolveIdSelection } from "../utils/resolve-id-selection.js";
  import { rovingFocus } from "../utils/roving-focus.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { syncDomOrder } from "../utils/sync-dom-order.js";

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();
  /**
   * @type {import("svelte/store").Writable<ReadonlyArray<{ id: string; complete: boolean; disabled: boolean; index: number; current: boolean }>>}
   */
  const steps = writable([]);
  /**
   * @type {import("svelte/store").Readable<Record<string, { id: string; complete: boolean; disabled: boolean; index: number; current: boolean }>>}
   */
  const stepsById = derived(steps, (steps) => keyBy(steps));
  const sharedPreventChangeOnClick = writable(preventChangeOnClick);

  /** @type {null | HTMLUListElement} */
  let listRef = null;

  /**
   * @type {import("svelte/store").Readable<boolean>}
   */
  const preventChangeOnClickReadable = {
    subscribe: sharedPreventChangeOnClick.subscribe,
  };

  // Batch child registration. Dedup and patch against `_` (this batch's
  // accumulator), not `$stepsById`. The derived store is the last flushed
  // value, so a same-batch id looks unregistered if you check it there.
  const batchedStepsUpdate = batchStoreUpdates(steps);

  // A step added after mount (e.g. by an `{#if}`) registers last, wherever
  // it renders. Set inside the batched update so afterUpdate sorts it into
  // DOM order once it has flushed.
  let needsDomSync = false;

  /**
   * @type {(step: { id: string; complete: boolean; disabled: boolean }) => void}
   */
  function add(step) {
    batchedStepsUpdate((_) => {
      const index = _.findIndex((_step) => _step.id === step.id);
      if (index !== -1) {
        return _.map((_step, i) =>
          i === index ? { ..._step, ...step } : _step,
        );
      }

      needsDomSync = true;
      return [
        ..._,
        {
          ...step,
          index: _.length,
          current: _.length === currentIndex,
        },
      ];
    });
  }

  /**
   * @type {(id: string) => void}
   */
  function remove(id) {
    batchedStepsUpdate((_) =>
      _.filter((step) => step.id !== id).map((step, i) => ({
        ...step,
        index: i,
      })),
    );
  }

  /**
   * @type {(index: number) => void}
   */
  function change(index) {
    if (preventChangeOnClick) return;

    if (selectedId === undefined) {
      currentIndex = index;
    } else {
      const step = $steps[index];
      if (!step) return;
      selectedId = step.id;
    }

    /** @event {number} change */
    dispatch("change", index);
  }

  /**
   * @type {(id: string) => void}
   */
  function show(id) {
    if (preventChangeOnClick) return;
    shownId = id;

    /**
     * A `flush` step was opened.
     * @event {{ id: string; index: number }} show
     */
    dispatch("show", { id, index: $stepsById[id].index });
  }

  /** Space to keep beside the open step, so the next one peeks in. */
  const SCROLL_MARGIN = 32;

  /** The step last scrolled to. */
  let scrolledTo = "";

  function scrollToShown() {
    // By position: the step may not have its `--shown` class yet.
    const step =
      listRef?.querySelectorAll(".bx--progress-step")[
        $stepsById[openId]?.index
      ];
    if (!(step instanceof HTMLElement)) return;
    scrolledTo = openId;
    scrollIntoViewX(listRef, step, SCROLL_MARGIN);
  }

  let listWidth = 0;
  let stopObserving = noop;

  /** @type {(node: HTMLUListElement | null) => void} */
  function observeWidth(node) {
    stopObserving();
    stopObserving = node
      ? observeResize(node, () => {
          if (node.clientWidth === listWidth) return;
          listWidth = node.clientWidth;
          scrollToShown();
        })
      : noop;
  }

  /**
   * The `selectedId` last resolved. A new one may name a step that registers
   * in the same update, so it is not replaced by a fallback until then.
   * @type {string | undefined}
   */
  let syncedId;

  /**
   * Resolve `currentIndex` from `selectedId` when set. If the selected id was
   * removed, keep the same index (next step) or clamp, and re-anchor
   * `selectedId` to whatever step that resolves to.
   * @type {() => void}
   */
  function syncSelection() {
    const idChanged = selectedId !== syncedId;
    syncedId = selectedId;
    if (selectedId === undefined) return;

    const resolved = resolveIdSelection({
      items: $steps,
      selectedId,
      currentIndex,
      idChanged,
    });
    if (!resolved) return;
    if (currentIndex !== resolved.index) currentIndex = resolved.index;
    syncedId = resolved.id;
    if (selectedId !== syncedId) selectedId = syncedId;
  }

  /**
   * Sort the registry into DOM order, so a step's index is its position.
   * @type {() => void}
   */
  function syncOrder() {
    steps.update((_) =>
      syncDomOrder({
        root: /** @type {HTMLUListElement} */ (listRef),
        selector: ".bx--progress-step",
        items: _,
      }),
    );
  }

  onMount(() => () => stopObserving());

  onMount(() =>
    // A keyed reorder moves steps without re-registering them.
    observeDomOrder(/** @type {HTMLUListElement} */ (listRef), {
      selector: ".bx--progress-step",
      getItems: () => $steps,
      onReorder: syncOrder,
    }),
  );

  afterUpdate(() => {
    if (needsDomSync && listRef) {
      needsDomSync = false;
      syncOrder();
    }
    if (flush && !vertical && openId !== scrolledTo) {
      scrollToShown();
    }
  });

  // Steps register through a batched store update, which a server render
  // finishes before. These let a step work out whether it's current as it
  // initializes: its index in render order, against `currentIndex` (or its
  // id against `selectedId`), as they stand at that moment.
  let initialized = 0;
  /** @type {{ claimIndex: () => number; currentIndex: number; selectedId: string | undefined }} */
  const initial = {
    claimIndex: () => initialized++,
    currentIndex,
    selectedId,
  };

  const statusTextStore = writable(statusText);
  $: statusTextStore.set(statusText);

  const flushStore = writable(flush);
  $: flushStore.set(flush);
  /** @type {import("svelte/store").Writable<string | undefined>} */
  const shownIdStore = writable(shownId);
  $: shownIdStore.set(shownId);
  $: openId = shownId ?? $steps[currentIndex]?.id ?? "";

  $: observeWidth(flush && !vertical ? listRef : null);

  createIdScope($$restProps.id, "progress-indicator");
  setContext("carbon:ProgressIndicator", {
    steps,
    stepsById,
    preventChangeOnClick: preventChangeOnClickReadable,
    statusText: statusTextStore,
    add,
    remove,
    change,
    flush: flushStore,
    shownId: shownIdStore,
    show,
    initial,
  });

  // One block, so the flags are always recomputed after syncSelection():
  // Svelte doesn't re-run a second one when currentIndex keeps its value, as
  // after a removal. Reading `$stepsById` reruns it on every add and remove.
  $: {
    if (selectedId !== undefined && $stepsById) {
      syncSelection();
    }
    steps.update((_) =>
      _.map((step, i) => ({
        ...step,
        current: i === currentIndex,
      })),
    );
  }
  $: sharedPreventChangeOnClick.set(preventChangeOnClick);
</script>

<ul
  bind:this={listRef}
  class:bx--progress={true}
  class:bx--progress--vertical={vertical}
  class:bx--progress--space-equal={spaceEqually && !vertical && !flush}
  class:bx--progress--flush={flush}
  class:bx--progress--flush-sm={flush && size === "sm"}
  {...$$restProps}
  use:rovingFocus={{
    selector: ".bx--progress-step-button",
    rtl: () => resolveLayoutDirection($layoutDirection, listRef) === "rtl",
    orientation: vertical ? "vertical" : "horizontal",
    skipDisabled: true,
    focusOnMove: false,
    getActiveIndex: () => {
      if (!listRef) return -1;
      const items = /** @type {(Element | null)[]} */ (
        Array.from(listRef.querySelectorAll(".bx--progress-step-button"))
      );
      return items.indexOf(document.activeElement);
    },
    onMove: (index, event) => {
      // Leave Alt/Ctrl/Meta+Arrow (Back, scroll) to the browser.
      if (hasModifierKey(event)) return;
      // Arrow keys would otherwise also scroll the page.
      event.preventDefault();
      /** @type {HTMLElement | undefined} */ (
        listRef?.querySelectorAll(".bx--progress-step-button")[index]
      )?.focus();
    },
  }}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <slot />
</ul>
