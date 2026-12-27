// @ts-check

/** How far a finger moves, in pixels, before a press is a slide. */
const SLOP = 6;

/** How long after a slide, in milliseconds, its click can still come. */
const CLICK_DELAY = 500;

/**
 * Make a strip of small marks one press area. A press beside a mark picks
 * the nearest one, and a finger can slide along the strip to the mark it
 * wants. The area is higher than the marks: see `.bx--viz-press-strip`.
 *
 * @param {HTMLElement} node
 * @param {import("./press-strip.js").PressStripOptions} options
 */
export function pressStrip(node, options) {
  let current = options;
  let listening = false;
  /** @type {null | { id: number; startX: number; slides: boolean }} */
  let press = null;
  let slidAt = Number.NEGATIVE_INFINITY;

  function marks() {
    return /** @type {HTMLElement[]} */ (
      Array.from(node.querySelectorAll(current.selector))
    );
  }

  /**
   * @param {ReadonlyArray<HTMLElement>} buttons
   * @param {number} clientX
   */
  function nearest(buttons, clientX) {
    let found = -1;
    let least = Number.POSITIVE_INFINITY;
    for (const [index, button] of buttons.entries()) {
      const { left, right, width } = button.getBoundingClientRect();
      if (width === 0) continue;
      const distance = Math.max(left - clientX, clientX - right, 0);
      if (distance < least) {
        least = distance;
        found = index;
      }
    }
    return found;
  }

  /** @param {number} clientX */
  function hold(clientX) {
    const buttons = marks();
    const index = nearest(buttons, clientX);
    if (index === -1) return;
    const strip = node.getBoundingClientRect();
    const mark = buttons[index].getBoundingClientRect();
    current.onHold({
      index,
      x: ((mark.left + mark.width / 2 - strip.left) / strip.width) * 100,
      label: buttons[index].getAttribute("aria-label") ?? "",
    });
  }

  /**
   * @param {number} clientX
   * @param {Event} event
   */
  function pick(clientX, event) {
    const buttons = marks();
    const index = nearest(buttons, clientX);
    if (index === -1) return;
    buttons[index].focus({ preventScroll: true });
    current.onPress(index, event);
  }

  /** @param {PointerEvent} event */
  function handlePointerdown(event) {
    slidAt = Number.NEGATIVE_INFINITY;
    if (press || event.pointerType === "mouse" || !event.isPrimary) return;
    press = { id: event.pointerId, startX: event.clientX, slides: false };
    // A pen can lift outside the strip, which the strip itself doesn't hear.
    follow("addEventListener");
    hold(event.clientX);
  }

  /** @param {PointerEvent} event */
  function handlePointermove(event) {
    if (event.pointerId !== press?.id) return;
    if (Math.abs(event.clientX - press.startX) > SLOP) press.slides = true;
    if (press.slides) hold(event.clientX);
  }

  /** @param {PointerEvent} event */
  function handlePointerup(event) {
    if (event.pointerId !== press?.id) return;
    const { slides } = press;
    release();
    if (!slides) return;
    // Not every browser follows a slide with a click.
    slidAt = performance.now();
    pick(event.clientX, event);
  }

  /** @param {"addEventListener" | "removeEventListener"} method */
  function follow(method) {
    const page = node.ownerDocument;
    page[method](
      "pointermove",
      /** @type {EventListener} */ (handlePointermove),
      true,
    );
    page[method](
      "pointerup",
      /** @type {EventListener} */ (handlePointerup),
      true,
    );
    page[method](
      "pointercancel",
      /** @type {EventListener} */ (handlePointercancel),
      true,
    );
  }

  /** @param {PointerEvent} event */
  function handlePointercancel(event) {
    if (event.pointerId === press?.id) release();
  }

  function release() {
    if (!press) return;
    press = null;
    follow("removeEventListener");
    current.onHold(null);
  }

  /** @param {MouseEvent} event */
  function handleClick(event) {
    // A click from the keyboard has no `detail`.
    if (event.detail > 0 && performance.now() - slidAt < CLICK_DELAY) {
      slidAt = Number.NEGATIVE_INFINITY;
      event.stopPropagation();
      return;
    }
    // A button handles its own click.
    const { target } = event;
    if (target instanceof Element && target.closest(current.selector)) return;
    pick(event.clientX, event);
  }

  /** @param {boolean} enabled */
  function sync(enabled) {
    if (enabled === listening) return;
    listening = enabled;
    const method = enabled ? "addEventListener" : "removeEventListener";
    node[method](
      "pointerdown",
      /** @type {EventListener} */ (handlePointerdown),
    );
    node[method]("click", /** @type {EventListener} */ (handleClick), true);
    if (!enabled) release();
  }

  sync(options.enabled);
  return {
    /** @param {import("./press-strip.js").PressStripOptions} next */
    update(next) {
      current = next;
      sync(next.enabled);
    },
    destroy: () => sync(false),
  };
}
