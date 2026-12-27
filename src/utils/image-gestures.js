// @ts-check

/** @typedef {import("./image-gestures.d.ts").ImageGesturesOptions} ImageGesturesOptions */

// How far a press moves before it is a drag, in pixels.
const SLOP = 4;
// A mouse wheel reports 100 and more per notch, a touchpad pinch a few.
const MAX_DELTA = 25;
const DELTA_ZOOM = 0.01;

/**
 * @param {HTMLElement} node
 * @param {ImageGesturesOptions} options
 */
export function imageGestures(node, options) {
  let current = options;
  let dragged = false;
  /** @type {Map<number, { x: number; y: number }>} */
  const pointers = new Map();

  /** @param {{ x: number; y: number }} point */
  function fromCorner({ x, y }) {
    const rect = node.getBoundingClientRect();
    return { x: x - rect.left, y: y - rect.top };
  }

  /** The middle of the pointers, and how far apart two of them are. */
  function measure() {
    const [a, b = a] = pointers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }

  /** @param {PointerEvent} event */
  function handlePointerdown(event) {
    if (event.button !== 0 || pointers.size === 2) return;
    if (pointers.size === 0) dragged = false;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  /** @param {PointerEvent} event */
  function handlePointermove(event) {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const next = { x: event.clientX, y: event.clientY };
    if (!dragged) {
      if (Math.hypot(next.x - last.x, next.y - last.y) < SLOP) return;
      dragged = true;
    }
    // Not on the press: a captured pointer clicks `node`, not the button.
    node.setPointerCapture?.(event.pointerId);

    const before = measure();
    pointers.set(event.pointerId, next);
    const after = measure();
    const pinched = before.distance > 0 && after.distance > 0;
    current.onMove({
      dx: before.x - after.x,
      dy: before.y - after.y,
      factor: pinched ? after.distance / before.distance : 1,
      at: fromCorner(after),
    });
  }

  /** @param {PointerEvent} event */
  function handlePointerend(event) {
    pointers.delete(event.pointerId);
    if (pointers.size > 0 || !dragged) return;
    // No click follows a touch drag, so the next one is a real press.
    setTimeout(() => {
      dragged = false;
    });
  }

  /** @param {MouseEvent} event */
  function handleClick(event) {
    if (!dragged) return;
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  }

  /** @param {WheelEvent} event */
  function handleWheel(event) {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const delta = Math.max(-MAX_DELTA, Math.min(MAX_DELTA, event.deltaY));
    current.onMove({
      dx: 0,
      dy: 0,
      factor: Math.exp(-delta * DELTA_ZOOM),
      at: fromCorner({ x: event.clientX, y: event.clientY }),
    });
  }

  node.addEventListener("pointerdown", handlePointerdown);
  node.addEventListener("pointermove", handlePointermove);
  node.addEventListener("pointerup", handlePointerend);
  node.addEventListener("pointercancel", handlePointerend);
  // Without a capture yet, a press can leave the node and end elsewhere.
  node.addEventListener("pointerleave", handlePointerend);
  node.addEventListener("click", handleClick, true);
  node.addEventListener("wheel", handleWheel, { passive: false });

  return {
    /** @param {ImageGesturesOptions} next */
    update(next) {
      current = next;
    },
    destroy() {
      node.removeEventListener("pointerdown", handlePointerdown);
      node.removeEventListener("pointermove", handlePointermove);
      node.removeEventListener("pointerup", handlePointerend);
      node.removeEventListener("pointercancel", handlePointerend);
      node.removeEventListener("pointerleave", handlePointerend);
      node.removeEventListener("click", handleClick, true);
      node.removeEventListener("wheel", handleWheel);
    },
  };
}
