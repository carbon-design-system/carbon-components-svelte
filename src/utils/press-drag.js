// @ts-check
import { getScrollableAncestors } from "./get-scrollable-ancestors.js";

/**
 * @typedef {import("./press-drag.js").PressDragOptions<any>} PressDragOptions
 */

/** How far a press moves before it's a drag, in px. */
const START_DISTANCE = 4;
/** How far a finger may slip during a long press, in px. */
const SLIP = 10;
/** How close to the edge of a scroll area the pointer scrolls it, in px. */
const EDGE = 40;
/** The fastest it scrolls, in px per second. */
const MAX_SPEED = 900;
/** The longest time one frame counts for, after a slow one. */
const MAX_FRAME_MS = 50;

/**
 * How fast to scroll an area with the pointer at `at`, in px per second.
 * @param {number} at
 * @param {number} start
 * @param {number} end
 */
export function edgeSpeed(at, start, end) {
  // A short area keeps a middle where nothing scrolls.
  const edge = Math.min(EDGE, (end - start) / 4);
  if (edge <= 0) return 0;
  const near = Math.max(start + edge - at, 0);
  const far = Math.max(at - end + edge, 0);
  return (Math.min(far / edge, 1) - Math.min(near / edge, 1)) * MAX_SPEED;
}

/**
 * Svelte action: a press on something in `node` that becomes a drag.
 *
 * With a mouse or a pen only, since a finger scrolls, unless `touch` or
 * `longPress` is set.
 * Until the pointer has moved 4px it's a click. Then `onMove` runs in every frame, because what is
 * under a still pointer changes as the area around it scrolls. `node` holds
 * the pointer for the drag, so the thing pressed may leave the page.
 *
 * @param {HTMLElement} node
 * @param {PressDragOptions} options
 */
export function pressDrag(node, options) {
  let current = options;
  /** @type {{ item: any; pointerId: number; x: number; y: number } | null} */
  let press = null;
  let dragging = false;
  let x = 0;
  let y = 0;
  let frame = 0;
  let frameTime = 0;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let longPressTimer;
  /** @type {HTMLElement[]} */
  let scrollers = [];

  /** @param {PointerEvent} event */
  function handlePointerdown(event) {
    if (press || event.button !== 0) return;
    const isTouch = event.pointerType === "touch";
    if (isTouch && !current.touch && !current.longPress) return;
    const item = current.onPress(event);
    if (item == null) return;
    ({ clientX: x, clientY: y } = event);
    press = { item, pointerId: event.pointerId, x, y };
    if (isTouch && current.longPress) {
      longPressTimer = setTimeout(start, current.longPress);
    }
    window.addEventListener("pointermove", handlePointermove);
    window.addEventListener("pointerup", handlePointerup);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", handleKeydown, true);
    // A link or an image would start the browser's own drag.
    node.addEventListener("dragstart", prevent);
  }

  /** @param {Event} event */
  function prevent(event) {
    event.preventDefault();
  }

  /** @param {PointerEvent} event */
  function handlePointermove(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    ({ clientX: x, clientY: y } = event);
    if (dragging) return;
    const distance = Math.hypot(x - press.x, y - press.y);
    if (longPressTimer) {
      if (distance > SLIP) end(false);
    } else if (distance >= START_DISTANCE) {
      start();
    }
  }

  function start() {
    longPressTimer = undefined;
    if (!press) return;
    dragging = true;
    node.setPointerCapture?.(press.pointerId);
    const page = document.scrollingElement;
    scrollers = /** @type {HTMLElement[]} */ (
      [node, ...getScrollableAncestors(node), page].filter(Boolean)
    );
    current.onStart?.(press.item);
    frameTime = performance.now();
    step(frameTime);
  }

  /** @param {number} now */
  function step(now) {
    if (!dragging || !press) return;
    scroll(Math.min(now - frameTime, MAX_FRAME_MS));
    frameTime = now;
    current.onMove({ x, y }, press.item);
    frame = requestAnimationFrame(step);
  }

  /** @param {number} ms */
  function scroll(ms) {
    if (current.sideways) scrollSideways(ms);
    if (current.sideways === "only") return;
    for (const el of scrollers) {
      const isPage = el === document.scrollingElement;
      const box = el.getBoundingClientRect();
      const top = isPage ? 0 : box.top;
      const bottom = isPage ? window.innerHeight : box.bottom;
      if (!isPage && (x < box.left || x > box.right)) continue;
      // Past the edge of one area, the area around it scrolls.
      if (y < top - EDGE || y > bottom + EDGE) continue;
      const speed = edgeSpeed(y, top, bottom);
      if (speed === 0) continue;
      const before = el.scrollTop;
      const by = (speed * ms) / 1000;
      el.scrollTop += by < 0 ? Math.floor(by) : Math.ceil(by);
      if (el.scrollTop !== before) return;
    }
  }

  /** @param {number} ms */
  function scrollSideways(ms) {
    for (const el of scrollers) {
      if (el === document.scrollingElement) continue;
      const box = el.getBoundingClientRect();
      if (y < box.top || y > box.bottom) continue;
      const by = (edgeSpeed(x, box.left, box.right) * ms) / 1000;
      if (by === 0) continue;
      const before = el.scrollLeft;
      el.scrollLeft += by < 0 ? Math.floor(by) : Math.ceil(by);
      if (el.scrollLeft !== before) return;
    }
  }

  /** @param {PointerEvent} event */
  function handlePointerup(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    if (dragging) {
      ({ clientX: x, clientY: y } = event);
      current.onMove({ x, y }, press.item);
      // The click that follows would select what was dragged. A new press can
      // come before the timer.
      window.addEventListener("click", swallow, true);
      window.addEventListener("pointerdown", stopSwallowing, true);
      setTimeout(stopSwallowing);
    }
    end(true);
  }

  /** @param {MouseEvent} event */
  function swallow(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  function stopSwallowing() {
    window.removeEventListener("click", swallow, true);
    window.removeEventListener("pointerdown", stopSwallowing, true);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key !== "Escape" || !dragging) return;
    // Only the drag ends, not the dialog it's in.
    event.preventDefault();
    event.stopImmediatePropagation();
    end(false);
    // The button is still down, and letting go of it is a click too.
    window.addEventListener("click", swallow, true);
    window.addEventListener("pointerdown", stopSwallowing, true);
    window.addEventListener("pointerup", () => setTimeout(stopSwallowing), {
      once: true,
    });
  }

  function cancel() {
    end(false);
  }

  /** @param {boolean} dropped */
  function end(dropped) {
    if (!press) return;
    const { item, pointerId } = press;
    const wasDragging = dragging;
    press = null;
    dragging = false;
    clearTimeout(longPressTimer);
    longPressTimer = undefined;
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", handlePointermove);
    window.removeEventListener("pointerup", handlePointerup);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", handleKeydown, true);
    node.removeEventListener("dragstart", prevent);
    if (!wasDragging) return;
    if (node.hasPointerCapture?.(pointerId)) {
      node.releasePointerCapture(pointerId);
    }
    current.onEnd(dropped, item);
  }

  /**
   * Without this the browser scrolls with the finger and cancels the drag.
   * @param {TouchEvent} event
   */
  function handleTouchmove(event) {
    if (dragging && event.cancelable) event.preventDefault();
  }

  node.addEventListener("pointerdown", handlePointerdown);
  if (options.longPress) {
    node.addEventListener("touchmove", handleTouchmove, { passive: false });
  }

  return {
    /** @param {PressDragOptions} options */
    update(options) {
      current = options;
    },
    destroy() {
      end(false);
      node.removeEventListener("pointerdown", handlePointerdown);
      node.removeEventListener("touchmove", handleTouchmove);
    },
  };
}
