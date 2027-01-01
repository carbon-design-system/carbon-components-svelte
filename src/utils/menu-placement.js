// @ts-check

/**
 * Place a menu along one viewport axis. It opens toward the axis's far end
 * from `after` (a pointer, or the anchor's far edge), and back from `before`
 * (the anchor's near edge) when it doesn't fit there. When it fits on
 * neither side, it pins to the far edge, so it stays on screen.
 *
 * `reverse` swaps the preference: back from `before` first, then from
 * `after`, else pinned to the near edge. On the inline axis of an RTL page,
 * the far edge is the left one.
 *
 * @param {Object} options
 * @param {number} options.before - Near edge of the anchor (left or top).
 * @param {number} options.after - Far edge of the anchor (right or bottom). Equal to `before` for a pointer.
 * @param {number} options.size - The menu's length along the axis.
 * @param {number} options.max - The viewport's length along the axis.
 * @param {boolean} [options.reverse=false]
 * @returns {number} The menu's near edge (its `left` or `top`).
 */
export function fitMenuAxis({ before, after, size, max, reverse = false }) {
  const forward = after + size <= max ? after : null;
  const backward = before - size >= 0 ? before - size : null;
  if (reverse) return backward ?? forward ?? Math.min(0, max - size);
  return forward ?? backward ?? Math.max(0, max - size);
}

/**
 * The side a menu opens on in place: `direction`, unless the menu doesn't
 * fit on that side of the window and the other side has more room, the
 * rule a portalled menu already follows. Keeps `direction` when the anchor
 * or menu has no layout (zero size), or the anchor is out of the window (a
 * menu open while scrolled away), where there's no view to fit.
 * @param {Element} anchor
 * @param {Element} menu
 * @param {"top" | "bottom"} direction
 * @returns {"top" | "bottom"}
 */
export function menuSide(anchor, menu, direction) {
  const a = anchor.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  if (a.height === 0 || m.height === 0) return direction;
  const height = document.documentElement.clientHeight;
  if (a.bottom < 0 || a.top > height) return direction;
  const below = height - a.bottom;
  const above = a.top;
  if (direction === "bottom" && m.height > below && above > below) return "top";
  if (direction === "top" && m.height > above && below > above) return "bottom";
  return direction;
}

/** @typedef {"start" | "center" | "end"} IntrinsicAlign */

/**
 * Align a menu above or below its anchor so it stays `margin` px inside the
 * viewport's sides. A menu that fits keeps `align`. One that runs past a
 * side takes the alignment that runs past least: `align`, then the anchor's
 * other edge, then its center. A menu with no width keeps `align`.
 *
 * The names are physical, as `physicalAlign` returns them: `start` lines
 * the menu up with the anchor's left edge and `end` with its right edge.
 *
 * @param {Object} options
 * @param {number} options.before - The anchor's left edge.
 * @param {number} options.after - The anchor's right edge.
 * @param {number} options.size - The menu's width.
 * @param {number} options.max - The viewport's width.
 * @param {IntrinsicAlign} options.align - The preferred alignment.
 * @param {number} [options.margin=8]
 * @returns {IntrinsicAlign}
 */
export function fitIntrinsicAlign({
  before,
  after,
  size,
  max,
  align,
  margin = 8,
}) {
  if (size <= 0) return align;
  /** @type {Record<IntrinsicAlign, number>} */
  const lefts = {
    start: before,
    center: (before + after - size) / 2,
    end: after - size,
  };
  /** @param {IntrinsicAlign} option */
  const overflow = (option) =>
    Math.max(0, margin - lefts[option]) +
    Math.max(0, lefts[option] + size - (max - margin));
  /** @type {IntrinsicAlign[]} */
  const others =
    align === "center"
      ? ["start", "end"]
      : [align === "start" ? "end" : "start", "center"];
  let best = align;
  for (const option of others) {
    if (overflow(option) < overflow(best)) best = option;
  }
  return best;
}

// One helper for menus, tooltips and popovers.
export { physicalAlign } from "./inline-align.js";

/**
 * Fit a menu that lines up with one edge of its anchor, as a list box menu
 * wider than its field does, inside the viewport's sides (`margin` px in).
 * A menu that fits keeps `align`; else it takes the anchor's other edge if
 * it fits there; else it keeps the edge with more room and narrows to that
 * room, but never below the anchor's width. A menu with no width, or a
 * viewport with none, keeps `align` at its width.
 *
 * Physical names, as `physicalAlign` returns them: `start` lines the menu
 * up with the anchor's left edge, `end` with its right edge.
 *
 * @param {Object} options
 * @param {number} options.before - The anchor's left edge.
 * @param {number} options.after - The anchor's right edge.
 * @param {number} options.size - The menu's width.
 * @param {number} options.max - The viewport's width.
 * @param {"start" | "end"} options.align - The preferred edge.
 * @param {number} [options.margin=8]
 * @returns {{ align: "start" | "end", width: number | null }} `width` is
 *   the width to narrow to, or `null` to keep the menu's own.
 */
export function fitEdgeMenu({ before, after, size, max, align, margin = 8 }) {
  if (size <= 0 || max <= 0) return { align, width: null };
  /** @param {"start" | "end"} edge */
  const room = (edge) =>
    edge === "start" ? max - margin - before : after - margin;
  if (size <= room(align)) return { align, width: null };
  const other = align === "start" ? "end" : "start";
  if (size <= room(other)) return { align: other, width: null };
  const edge = room(other) > room(align) ? other : align;
  return { align: edge, width: Math.max(room(edge), after - before) };
}

/**
 * `fitEdgeMenu` for a rendered list box menu, with `align` along the text.
 *
 * @param {Element} menu
 * @param {Element} anchor - The field or the box that the menu lines up with.
 * @param {"start" | "end"} align
 * @returns {{ align: "start" | "end", width: number | null }}
 */
export function fitMenuToWindow(menu, anchor, align) {
  const rtl = getComputedStyle(menu).direction === "rtl";
  /** @param {"start" | "end"} edge */
  const mirror = (edge) => (rtl ? (edge === "start" ? "end" : "start") : edge);
  const box = anchor.getBoundingClientRect();
  const fit = fitEdgeMenu({
    before: box.left,
    after: box.right,
    size: menu.getBoundingClientRect().width,
    max: document.documentElement.clientWidth,
    align: mirror(align),
  });
  return { align: mirror(fit.align), width: fit.width };
}
