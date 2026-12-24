// @ts-check
import { observeResize } from "./shared-observer.js";

/** Browsers don't balance more lines than this. */
const MAX_BALANCED_LINES = 6;

const FLOW = new Set([
  "block",
  "contents",
  "flow-root",
  "list-item",
  "-webkit-box",
]);

/** @type {Set<HTMLElement>} */
const queue = new Set();

/**
 * @typedef {object} Bubble
 * @property {HTMLElement} host The list item, as wide as the log.
 * @property {number} hostWidth
 * @property {number} width
 * @property {number} height
 */

/** The bubbles in use, with their sizes when they were last fitted. @type {Map<HTMLElement, Bubble>} */
const active = new Map();

/**
 * The boxes that take up width in `parent`: its lines of text, and elements
 * that aren't plain blocks of text, such as a button or a padded code block.
 * @param {Element} parent
 * @param {boolean} rtl
 * @returns {DOMRect[]}
 */
function contentRects(parent, rtl) {
  return [...parent.childNodes].flatMap((child) => {
    if (child instanceof Text) {
      const range = document.createRange();
      range.selectNodeContents(child);
      return [...range.getClientRects()];
    }
    if (!(child instanceof Element)) return [];
    const style = getComputedStyle(child);
    if (style.position === "absolute" || style.position === "fixed") return [];
    const end = rtl ? "Left" : "Right";
    const padded =
      Number.parseFloat(style[`padding${end}`]) > 0 ||
      Number.parseFloat(style[`border${end}Width`]) > 0;
    return FLOW.has(style.display) && !padded
      ? contentRects(child, rtl)
      : [...child.getClientRects()];
  });
}

/**
 * The empty space after the widest line of `node`, in pixels.
 * @param {HTMLElement} node
 */
function spaceAfterText(node) {
  const { direction, paddingLeft, paddingRight } = getComputedStyle(node);
  const rtl = direction === "rtl";
  const box = node.getBoundingClientRect();
  const rects = contentRects(node, rtl).filter(({ width }) => width > 0);
  if (rects.length === 0) return 0;
  return rtl
    ? Math.min(...rects.map(({ left }) => left)) -
        box.left -
        Number.parseFloat(paddingLeft)
    : box.right -
        Number.parseFloat(paddingRight) -
        Math.max(...rects.map(({ right }) => right));
}

/** @param {HTMLElement} node */
function isLong(node) {
  const { lineHeight } = getComputedStyle(node);
  return (
    node.clientHeight > Number.parseFloat(lineHeight) * (MAX_BALANCED_LINES + 1)
  );
}

/** @param {HTMLElement} node */
function reset(node) {
  node.style.removeProperty("max-width");
  node.style.removeProperty("text-wrap");
}

// All bubbles take each step together. One after another, every write would
// make the next read lay out the whole log again.
function fitQueued() {
  const nodes = [...queue].filter((node) => node.offsetWidth > 0);
  queue.clear();
  for (const node of nodes) {
    reset(node);
    node.style.setProperty("text-wrap", "balance");
  }
  for (const node of nodes.filter(isLong)) {
    node.style.setProperty("text-wrap", "pretty");
  }
  const sizes = nodes.map((node) => ({
    node,
    height: node.offsetHeight,
    width: node.offsetWidth,
    space: Math.floor(spaceAfterText(node)),
  }));
  for (const { node, width, space } of sizes) {
    if (space > 0) node.style.maxWidth = `${width - space}px`;
  }
  // Something in it needed the width after all.
  for (const { node } of sizes.filter(
    ({ node, height }) => node.offsetHeight > height,
  )) {
    node.style.removeProperty("max-width");
  }
  for (const node of nodes) {
    const bubble = active.get(node);
    if (!bubble) continue;
    bubble.hostWidth = bubble.host.offsetWidth;
    bubble.width = node.offsetWidth;
    bubble.height = node.offsetHeight;
  }
}

/** @param {HTMLElement} node */
function fitSoon(node) {
  if (queue.size === 0) queueMicrotask(fitQueued);
  queue.add(node);
}

function fitAll() {
  for (const node of active.keys()) fitSoon(node);
}

/**
 * Svelte action: make a bubble of text as wide as its widest line, with
 * lines of about the same length. CSS balances the lines, but a box whose
 * text wraps keeps all the width it could take.
 *
 * It measures again when the bubble's list item gets another width, when the
 * content changes, and when a web font has loaded.
 *
 * @param {HTMLElement} node
 * @param {boolean} enabled
 */
export function fitBubble(node, enabled) {
  /** @type {undefined | (() => void)} */
  let stop;

  function start() {
    if (active.size === 0) {
      document.fonts?.addEventListener("loadingdone", fitAll);
    }
    const host = node.closest("li") ?? node;
    const bubble = { host, hostWidth: 0, width: 0, height: 0 };
    active.set(node, bubble);
    fitSoon(node);
    const stopHost = observeResize(host, () => {
      if (host.offsetWidth !== bubble.hostWidth) fitSoon(node);
    });
    // `loadingdone` waits for every font of the page. Each one that arrives
    // before can wrap the text anew. In a frame, as a write to the element
    // that is being observed would be a resize loop.
    const stopNode = observeResize(node, () => {
      if (
        node.offsetWidth !== bubble.width ||
        node.offsetHeight !== bubble.height
      ) {
        requestAnimationFrame(() => {
          if (active.has(node)) fitSoon(node);
        });
      }
    });
    const observer = new MutationObserver(() => fitSoon(node));
    observer.observe(node, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    return () => {
      stopHost();
      stopNode();
      observer.disconnect();
      queue.delete(node);
      active.delete(node);
      if (active.size === 0) {
        document.fonts?.removeEventListener("loadingdone", fitAll);
      }
      reset(node);
    };
  }

  /** @param {boolean} next */
  function update(next) {
    if (next === !!stop) return;
    stop?.();
    stop = next ? start() : undefined;
  }

  update(enabled);

  return {
    update,
    destroy() {
      stop?.();
    },
  };
}
