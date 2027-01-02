// @ts-check
import { hasOwnText } from "./element.js";

/**
 * @typedef {{ left: number; top: number; width: number; height: number }} Box
 * @typedef {{ element: Element; rect: Box; layer: Element | null }} Target
 */

const TARGET = [
  "a[href]",
  "button",
  "input:not([type='hidden'])",
  "select",
  "textarea",
  "summary",
  "[role='button']",
  "[role='link']",
  "[role='checkbox']",
  "[role='radio']",
  "[role='switch']",
  "[role='tab']",
  "[role='menuitem']",
  "[role='option']",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/**
 * The box of a control together with its labels, which work as the control.
 * @param {Element} element
 * @returns {Box}
 */
function targetBox(element) {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (const label of /** @type {HTMLInputElement} */ (element).labels ?? []) {
    const box = label.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1) continue;
    left = Math.min(left, box.left);
    top = Math.min(top, box.top);
    right = Math.max(right, box.right);
    bottom = Math.max(bottom, box.bottom);
  }
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * The fixed or sticky box that an element moves with. One that lies over the
 * page only for now doesn't crowd what is below it.
 * @param {Element} element
 */
function layerOf(element) {
  /** @type {Element | null} */
  let node =
    element instanceof HTMLElement ? element : element.closest("*:not(svg *)");
  while (node) {
    const { position } = getComputedStyle(node);
    if (position === "fixed" || position === "sticky") return node;
    node = /** @type {HTMLElement} */ (node).offsetParent;
  }
  return null;
}

/**
 * @param {Box} a
 * @param {Box} b
 */
function contains(a, b) {
  return (
    a.left <= b.left + 0.5 &&
    a.top <= b.top + 0.5 &&
    a.left + a.width >= b.left + b.width - 0.5 &&
    a.top + a.height >= b.top + b.height - 0.5
  );
}

/** @param {Box} box */
const centerOf = ({ left, top, width, height }) => [
  left + width / 2,
  top + height / 2,
];

/**
 * How far a circle of `size` around a target reaches into another one, or
 * into the circle of another small one.
 * @param {Box} box
 * @param {Box} other
 * @param {number} size
 */
function overlapOf(box, other, size) {
  const [x, y] = centerOf(box);
  const dx = Math.max(other.left - x, 0, x - (other.left + other.width));
  const dy = Math.max(other.top - y, 0, y - (other.top + other.height));
  const intoBox = size / 2 - Math.hypot(dx, dy);
  if (other.width >= size && other.height >= size) return intoBox;
  const [otherX, otherY] = centerOf(other);
  return Math.max(intoBox, size - Math.hypot(x - otherX, y - otherY));
}

/**
 * The targets that are too small by WCAG 2.5.8: smaller than `size`, with
 * another target closer than that size would be. A link in a sentence may be
 * smaller.
 * @param {Element[]} elements
 * @param {number} size
 */
export function crowdedTargets(elements, size) {
  /** @type {Target[]} */
  const targets = [];
  for (const element of elements) {
    if (!element.matches(TARGET) || element.matches(":disabled")) continue;
    const parent = element.parentElement;
    if (
      parent &&
      hasOwnText(parent) &&
      getComputedStyle(element).display.startsWith("inline")
    ) {
      continue;
    }
    targets.push({
      element,
      rect: targetBox(element),
      layer: layerOf(element),
    });
  }
  return targets.flatMap(({ element, rect, layer }) => {
    if (rect.width >= size && rect.height >= size) return [];
    let overlap = 0.01;
    /** @type {Element | null} */
    let by = null;
    for (const other of targets) {
      if (
        other.element === element ||
        other.layer !== layer ||
        contains(rect, other.rect) ||
        contains(other.rect, rect)
      ) {
        continue;
      }
      const reach = overlapOf(rect, other.rect, size);
      if (reach > overlap) {
        overlap = reach;
        by = other.element;
      }
    }
    return by ? [{ element, rect, by, overlap }] : [];
  });
}
