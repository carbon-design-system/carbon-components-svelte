<script>
  /**
   * @restProps {div}
   * @slot {{ direction: "bottom" | "top" | "left" | "right" }}
   */

  /**
   * Required. Specify the anchor element to position the floating content relative to.
   * When using `bind:this`, this may be `null` initially until the element is mounted.
   * @type {null | HTMLElement}
   */
  export let anchor;

  /**
   * Set the preferred direction of the floating content.
   * The component will flip to the opposite direction
   * if there is not enough space.
   * @type {"bottom" | "top" | "left" | "right"}
   */
  export let direction = "bottom";

  /**
   * Set to `true` to open the floating content.
   * @type {boolean}
   */
  export let open = false;

  /**
   * Vertical gap in pixels when direction is top.
   * @type {number}
   */
  export let gapTop = 0;

  /**
   * Vertical gap in pixels when direction is bottom.
   * @type {number}
   */
  export let gapBottom = 0;

  /**
   * Horizontal gap in pixels when direction is left (space between anchor left and tooltip right).
   * @type {number}
   */
  export let horizontalGapLeft = 0;

  /**
   * Horizontal gap in pixels when direction is right (space between anchor right and tooltip left).
   * @type {number}
   */
  export let horizontalGapRight = 0;

  /**
   * Vertical offset in pixels when direction is left.
   * @type {number}
   */
  export let verticalAlignOffsetLeft = 0;

  /**
   * Vertical offset in pixels when direction is right.
   * @type {number}
   */
  export let verticalAlignOffsetRight = 0;

  /**
   * Specify the z-index of the floating portal.
   * By default, this value supersedes the z-index
   * of modals (9000) and list box menus (9100).
   */
  export let zIndex = FLOATING_PORTAL_Z_INDEX;

  /**
   * Set to `true` to use the content's intrinsic width instead of the anchor width.
   * Position along the anchor edge is controlled by `intrinsicAlign`.
   * When `false` (default), the portal width matches the anchor.
   * @type {boolean}
   */
  export let intrinsicWidth = false;

  /**
   * When `intrinsicWidth` is true, align the floating box to the anchor (Carbon-style):
   * - `top` / `bottom`: horizontal alignment (`start` = anchor left, `center`, `end` = anchor right).
   * - `left` / `right`: vertical alignment (`start` = anchor top, `center`, `end` = anchor bottom).
   * Ignored when `intrinsicWidth` is false.
   * @type {"start" | "center" | "end"}
   */
  export let intrinsicAlign = "center";

  /**
   * Control when a resolved flip side is reused instead of recomputed on the
   * next position update:
   * - `"none"` (default): recompute the flip on every update.
   * - `"after-flip"`: once the content flips away from `direction` (the
   *   preferred side does not fit), reuse that side for the rest of the open
   *   session. Recomputes freely until a flip actually happens, so a floating
   *   element whose content resizes (e.g. a tooltip whose text changes to
   *   something narrower) does not snap back to the preferred side mid-session.
   * - `"always"`: lock whichever side the initial open settles on (flipped or
   *   not) for the rest of the open session, so later scroll/resize updates
   *   only reposition along that side instead of re-evaluating the flip.
   * @type {"none" | "after-flip" | "always"}
   */
  export let lockDirection = "none";

  /**
   * Obtain a reference to the floating portal element.
   * @type {null | HTMLElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * DOM node to mount the portal into. When unset, uses the anchor's nearest
   * `<dialog>` or `[popover]`, else the fullscreen element holding the anchor,
   * else `document.body`.
   * @type {HTMLElement | null}
   */
  export let target = null;

  import { onMount, tick } from "svelte";
  import { FLOATING_PORTAL_Z_INDEX } from "../constants/layout.js";
  import { fixedBlockOffset } from "../utils/fixed-block-offset.js";
  import { floatingPosition } from "../utils/floating-position.js";
  import { getScrollableAncestors } from "../utils/get-scrollable-ancestors.js";
  import { observeMove } from "../utils/observe-move.js";
  import { rafThrottle } from "../utils/raf-throttle.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import Portal from "./Portal.svelte";
  import { getFullscreenRoot } from "./portal-utils.js";

  let mounted = true;

  /** @type {Array<HTMLElement | Document>} */
  let scrollableAncestors = [];

  function addScrollListeners() {
    for (const el of scrollableAncestors) {
      el.addEventListener("scroll", scheduleUpdate, { passive: true });
    }
  }

  function removeScrollListeners() {
    for (const el of scrollableAncestors) {
      el.removeEventListener("scroll", scheduleUpdate);
    }
  }

  // Pooled `window` scroll/resize listeners: many `FloatingPortal` instances
  // (every Tooltip, ListBoxMenu, Menu, ...) can be mounted at once while only
  // a few are ever open, so each instance shares one real window listener
  // per event type instead of registering its own for its whole mount
  // lifetime.
  /** @type {(() => void)[]} */
  let unlisteners = [];

  // A transition or animation on an ancestor of the anchor (a Modal sliding
  // in) moves the anchor without a scroll, a resize or a change to the
  // anchor's own style or class. Place again once it ends.
  /** @param {Event} event */
  function onMotionEnd(event) {
    const { target } = event;
    if (anchor && target instanceof Node && target.contains(anchor)) {
      scheduleUpdate();
    }
  }

  function addWindowListeners() {
    // The `$: if (open)` caller also runs during server rendering.
    if (typeof window === "undefined" || unlisteners.length > 0) return;
    unlisteners = [
      addPooledListener("scroll", scheduleUpdate, { passive: true }),
      addPooledListener("resize", scheduleUpdate, { passive: true }),
      addPooledListener("transitionend", onMotionEnd),
      addPooledListener("animationend", onMotionEnd),
    ];
  }

  function removeWindowListeners() {
    for (const unlisten of unlisteners) unlisten();
    unlisteners = [];
  }

  onMount(() => {
    return () => {
      mounted = false;
      unobserveAnchor();
      unobserveAnchorMove();
      unobserveFloating();
      removeScrollListeners();
      removeWindowListeners();
      scheduleUpdate.cancel();
    };
  });

  /** @type {{ top: number, left: number, width?: number, actualDirection: "bottom" | "top" | "left" | "right", caretNudgePx?: number }} */
  let pos = {
    top: 0,
    left: 0,
    // A side placement measures the content's own width.
    width: direction === "left" || direction === "right" ? undefined : 0,
    actualDirection: direction,
    caretNudgePx: undefined,
  };

  /**
   * Where a `fixed` box in the target measures from, as a distance from the
   * window's corner: not zero in a transformed target.
   */
  let fixedOffset = { x: 0, y: 0 };

  /** @type {MutationObserver | null} */
  let anchorObserver = null;

  function observeAnchor() {
    if (!anchor || anchorObserver) return;
    anchorObserver = new MutationObserver(scheduleUpdate);
    anchorObserver.observe(anchor, {
      attributes: true,
      attributeFilter: ["style", "class"],
    });
  }

  function unobserveAnchor() {
    anchorObserver?.disconnect();
    anchorObserver = null;
  }

  // Content added or removed elsewhere (a notification above a Modal's
  // field) moves the anchor without a scroll, a resize or a change to the
  // anchor itself.
  /** @type {(() => void) | null} */
  let stopObservingMove = null;

  function observeAnchorMove() {
    if (!anchor || stopObservingMove) return;
    stopObservingMove = observeMove(anchor, scheduleUpdate);
  }

  function unobserveAnchorMove() {
    stopObservingMove?.();
    stopObservingMove = null;
  }

  /** @type {(() => void) | null} */
  let stopObservingFloating = null;

  // Reposition when the floating content itself resizes (e.g. a tooltip whose
  // text swaps). Caret nudge for intrinsic `start`/`end` alignment depends on
  // the floating width, so a stale width leaves the caret off the anchor.
  function observeFloating() {
    if (
      !ref ||
      stopObservingFloating ||
      typeof ResizeObserver === "undefined"
    ) {
      return;
    }
    // Reposition synchronously (not rAF-throttled). ResizeObserver fires after
    // layout but before paint, so updating here applies the corrected position
    // in the same frame the content resized — no one-frame caret drift.
    stopObservingFloating = observeResize(ref, () => updatePosition());
  }

  function unobserveFloating() {
    stopObservingFloating?.();
    stopObservingFloating = null;
  }

  // Default portal target: nearest <dialog> or [popover] on the anchor, else
  // the fullscreen element holding it (read when opened, since fullscreen can
  // start any time). `target` wins.
  $: effectiveTarget =
    target ??
    anchor?.closest("dialog,[popover]") ??
    (open ? getFullscreenRoot(anchor) : null);

  // Inside dialog/popover, absolute is relative to the target, not the viewport.
  // Use fixed + zero scroll offsets; scroll offsets only apply on document.body.
  $: useFixedPosition =
    effectiveTarget != null &&
    typeof document !== "undefined" &&
    effectiveTarget !== document.body;

  // The side latched for the rest of an open session per `lockDirection`.
  // Reset each open session.
  /** @type {"bottom" | "top" | "left" | "right" | null} */
  let lockedDirection = null;

  // A box in the page scrolls along with an anchor past the window's side, as
  // in a table that scrolls, and would make the page scroll sideways too.
  let anchorPastSide = false;

  // Content that slides back into the window (`slideIntoWindow`) leaves its
  // box behind, past the edge, where it would make the page scroll.
  let slidPastEdge = false;

  /**
   * Whether the box, placed from the window's corner, reaches past the window
   * on the axis its content slides along.
   * @param {{ top: number, left: number, actualDirection: string }} placed
   * @param {DOMRect} box
   */
  function pastEdge({ top, left, actualDirection }, box) {
    const { clientWidth, clientHeight } = document.documentElement;
    if (actualDirection === "left" || actualDirection === "right") {
      return top < 0 || top + box.height > clientHeight;
    }
    const share = { start: 0, center: 0.5, end: 1 }[intrinsicAlign];
    const start = left - (intrinsicWidth ? box.width * share : 0);
    return start < 0 || start + box.width > clientWidth;
  }

  function updatePosition() {
    if (!mounted || !anchor || !ref) return;

    const anchorRect = anchor.getBoundingClientRect();
    const floatingRect = ref.getBoundingClientRect();
    anchorPastSide =
      anchorRect.left < 0 ||
      anchorRect.right > document.documentElement.clientWidth;

    fixedOffset =
      useFixedPosition && effectiveTarget
        ? fixedBlockOffset(effectiveTarget)
        : { x: 0, y: 0 };

    /** @param {boolean} fixed */
    const place = (fixed) =>
      floatingPosition({
        anchorRect,
        floatingRect,
        viewport: {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          scrollX: window.scrollX,
          scrollY: window.scrollY,
        },
        direction,
        lockedDirection: lockedDirection ?? undefined,
        useFixedPosition: fixed,
        intrinsicWidth,
        intrinsicAlign,
        gapTop,
        gapBottom,
        horizontalGapLeft,
        horizontalGapRight,
        verticalAlignOffsetLeft,
        verticalAlignOffsetRight,
      });
    slidPastEdge =
      ref.hasAttribute("data-floating-slides") &&
      pastEdge(place(true), floatingRect);
    pos = place(useFixedPosition || anchorPastSide || slidPastEdge);

    // Latch the side only once it actually flips away from the preferred
    // direction. Until then keep recomputing, so the initial layout passes
    // (which run before the content's final width is known for side
    // placements) can still flip. Once flipped, stay flipped for the session
    // so a content resize does not snap the box back.
    if (
      lockDirection === "after-flip" &&
      lockedDirection === null &&
      pos.actualDirection !== direction
    ) {
      lockedDirection = pos.actualDirection;
    }
  }

  // Lock whatever side the open-time layout passes settled on, flipped or
  // not, so a later scroll/resize/mutation update repositions along that
  // side instead of re-running the flip check mid-interaction. Called once
  // the settling passes finish (see the `open` effect below), not from
  // `updatePosition()` itself. Locking there would latch onto the very
  // scroll/resize update that triggered the call, defeating the point.
  function lockAfterSettling() {
    if (lockDirection === "always" && lockedDirection === null) {
      lockedDirection = pos.actualDirection;
    }
  }

  const scheduleUpdate = rafThrottle(updatePosition);

  // Re-place when the alignment or the side changes while open.
  // Compared by value: `ref` is a `bind:this` target, re-invalidated on
  // every update, so it can't gate this.
  let placedAlign = intrinsicAlign;
  $: if (intrinsicAlign !== placedAlign) {
    placedAlign = intrinsicAlign;
    if (open) scheduleUpdate();
  }
  let placedDirection = direction;
  $: if (direction !== placedDirection) {
    placedDirection = direction;
    lockedDirection = null;
    if (open) scheduleUpdate();
  }

  $: actualDirection = pos.actualDirection;

  $: useIntrinsicWidthVertical =
    intrinsicWidth &&
    (actualDirection === "top" || actualDirection === "bottom");

  $: intrinsicTranslateX = useIntrinsicWidthVertical
    ? intrinsicAlign === "center"
      ? "transform: translateX(-50%)"
      : intrinsicAlign === "end"
        ? "transform: translateX(-100%)"
        : null
    : null;

  $: portalStyle = [
    useFixedPosition || anchorPastSide || slidPastEdge
      ? "position: fixed"
      : "position: absolute",
    `top: ${pos.top - fixedOffset.y}px`,
    `left: ${pos.left - fixedOffset.x}px`,
    intrinsicTranslateX,
    !useIntrinsicWidthVertical && pos.width != null
      ? `width: ${pos.width}px`
      : null,
    `z-index: ${zIndex}`,
    pos.caretNudgePx == null
      ? null
      : `--ccs-tooltip-caret-nudge: ${pos.caretNudgePx}px`,
  ]
    .filter(Boolean)
    .join("; ");

  $: if (open) {
    addWindowListeners();
  } else {
    removeWindowListeners();
    unobserveAnchor();
    unobserveAnchorMove();
    unobserveFloating();
    removeScrollListeners();
    scrollableAncestors = [];
    scheduleUpdate.cancel();
    // Recompute the side fresh on the next open.
    lockedDirection = null;
  }

  $: if (open && anchor && ref) {
    unobserveAnchor();
    unobserveAnchorMove();
    unobserveFloating();
    removeScrollListeners();
    scrollableAncestors = getScrollableAncestors(anchor);
    addScrollListeners();
    observeAnchor();
    observeAnchorMove();
    observeFloating();
    tick().then(() => {
      updatePosition();
      // Second pass after layout: side placements need width; intrinsic caret needs stable rect.
      const needsSecondLayoutPass =
        direction === "left" ||
        direction === "right" ||
        (intrinsicWidth && (direction === "top" || direction === "bottom"));
      if (needsSecondLayoutPass) {
        requestAnimationFrame(() => {
          updatePosition();
          lockAfterSettling();
        });
      } else {
        lockAfterSettling();
      }
    });
  }
</script>

{#if open}
  <Portal
    bind:ref
    target={effectiveTarget}
    {...$$restProps}
    data-floating-portal
    data-floating-direction={pos.actualDirection}
    data-floating-intrinsic-align={intrinsicWidth ? intrinsicAlign : undefined}
    style={portalStyle}
  >
    <slot direction={actualDirection} />
  </Portal>
{/if}
