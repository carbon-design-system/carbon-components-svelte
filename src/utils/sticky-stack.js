// @ts-check
import { shellBottom } from "../UIShell/nav-store.js";
import { observeResize } from "./shared-observer.js";
import { insertByDomOrder } from "./sort-by-dom-order.js";

const CLIPPING_OVERFLOW = /auto|scroll|hidden|overlay/;

/**
 * @typedef {object} StackEntry
 * @property {HTMLElement} node
 * @property {boolean} stacked Whether the stack sets the entry's `top`.
 * @property {boolean} covers Whether later entries stick below this one.
 * @property {number} tuck Pixels of the entry past the edge while it sticks.
 * @property {(top: number, inset: number) => void} onTop Called with a stacked entry's `top`, and how far below the edge of the container that is, in pixels.
 */

/**
 * @typedef {object} Stack
 * @property {HTMLElement} container
 * @property {StackEntry[]} entries Top-edge sticky elements, in DOM order.
 * @property {Map<HTMLElement, number>} heights
 * @property {number} header Room in pixels that a UI Shell `ShellBanner` and `Header` cover at the top.
 * @property {boolean} queued
 * @property {() => void} stopHeader
 */

/** @type {Map<HTMLElement, Stack>} */
const stacks = new Map();

/**
 * The element `node` sticks within at its top edge: its nearest ancestor
 * that clips overflow vertically, or the root element when the page scrolls.
 * An ancestor that only scrolls sideways (`overflow: auto clip`) is not one.
 *
 * @param {HTMLElement} node
 * @returns {HTMLElement}
 */
export function stickyContainer(node) {
  const root = node.ownerDocument.documentElement;
  const body = node.ownerDocument.body;
  for (
    let element = node.parentElement;
    element && element !== body && element !== root;
    element = element.parentElement
  ) {
    if (CLIPPING_OVERFLOW.test(getComputedStyle(element).overflowY)) {
      return element;
    }
  }
  return root;
}

/** @param {Stack} stack */
function layout(stack) {
  if (stack.entries.length === 0) return;
  // Read every fixed `top` before writing the stacked ones.
  const fixed = stack.entries.map((entry) =>
    entry.stacked ? 0 : Number.parseFloat(getComputedStyle(entry.node).top),
  );
  // A `top` counts from the padding of a scroll box, where what scrolls past
  // a bar would show above it. A bar sticks at the edge instead.
  const { container, header } = stack;
  const isPage = container === container.ownerDocument.documentElement;
  const padding = isPage
    ? 0
    : Number.parseFloat(getComputedStyle(container).paddingTop) || 0;
  let bottom = header - padding;
  /** @type {Array<[StackEntry, number]>} */
  const stackedTops = [];
  stack.entries.forEach((entry, index) => {
    const top = entry.stacked ? bottom - entry.tuck : fixed[index] || 0;
    if (entry.stacked) stackedTops.push([entry, top]);
    if (!entry.covers) return;
    bottom = Math.max(bottom, top + (stack.heights.get(entry.node) ?? 0));
  });
  for (const [entry, top] of stackedTops) entry.onTop(top, top + padding);
  // Only a stack publishes, so a page whose bars keep their own offsets
  // reads as it did, in a `TableOfContents` too.
  if (stackedTops.some(([entry]) => entry.covers)) {
    container.style.setProperty("--ccs-sticky-offset", `${bottom + padding}px`);
  } else {
    container.style.removeProperty("--ccs-sticky-offset");
  }
}

/** @param {Stack} stack */
function schedule(stack) {
  if (stack.queued) return;
  stack.queued = true;
  queueMicrotask(() => {
    stack.queued = false;
    layout(stack);
  });
}

/**
 * Add a top-edge sticky element to the stack of its scroll container. A
 * stacked entry sticks below the UI Shell `Header` (when the page scrolls)
 * and below every entry before it. In a scroll box it goes up to the edge,
 * past the box's padding. The container publishes the bottom of the lowest
 * entry as `--ccs-sticky-offset`, in pixels from its edge, while it holds a
 * stacked entry.
 *
 * @param {HTMLElement} node
 * @param {boolean} stacked
 * @param {(top: number, inset: number) => void} onTop
 * @param {{ within?: HTMLElement, covers?: boolean, tuck?: number }} [options] `within`:
 * look for the scroll container from this element up. `covers: false`: the
 * entry leaves no room for itself, such as a table's header, which leaves
 * with its table. `tuck`: how many pixels of the entry go past the edge
 * before it sticks. An entry with a fixed `top` has them in its `top`.
 * @returns {{ update: (stacked: boolean, tuck?: number) => void, leave: () => void }}
 */
export function joinStack(
  node,
  stacked,
  onTop,
  { within = node, covers = true, tuck = 0 } = {},
) {
  const container = stickyContainer(within);
  let stack = stacks.get(container);
  if (!stack) {
    const created = /** @type {Stack} */ ({
      container,
      entries: [],
      heights: new Map(),
      header: 0,
      queued: false,
      stopHeader: () => {},
    });
    if (container === container.ownerDocument.documentElement) {
      created.stopHeader = shellBottom.subscribe((offset) => {
        created.header = offset;
        schedule(created);
      });
    }
    stack = created;
    stacks.set(container, stack);
  }
  const current = stack;

  /** @type {StackEntry} */
  const entry = { node, stacked, covers, tuck, onTop };
  current.entries = insertByDomOrder(current.entries, entry);
  const stopResize = observeResize(node, (resized) => {
    current.heights.set(
      node,
      resized.borderBoxSize?.[0]?.blockSize ??
        node.getBoundingClientRect().height,
    );
    schedule(current);
  });
  schedule(current);

  return {
    update(next, nextTuck = 0) {
      if (next === entry.stacked && nextTuck === entry.tuck) return;
      entry.stacked = next;
      entry.tuck = nextTuck;
      schedule(current);
    },
    leave() {
      stopResize();
      current.heights.delete(node);
      current.entries = current.entries.filter((item) => item !== entry);
      if (current.entries.length > 0) {
        schedule(current);
        return;
      }
      current.stopHeader();
      current.container.style.removeProperty("--ccs-sticky-offset");
      stacks.delete(current.container);
    },
  };
}
