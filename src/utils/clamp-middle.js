// @ts-check
import { cutText } from "./cut-text.js";
import { observeResize } from "./shared-observer.js";

/**
 * Stands in for a text node whose text shows in the cut copy. The framework
 * keeps its node and can write to it at any time; CSS collapses the line
 * break at the start of a line, and copying leaves it out.
 */
const MOVED = "\n";

// The page rounds widths to 1/64px and the canvas doesn't, so a box as wide
// as its text could come out too narrow for it.
const ROUNDING = 0.25;
const PAGE_ROUNDING = 1 / 32;

/** @type {CanvasRenderingContext2D | null | undefined} */
let pen;

/** @typedef {{ font: string; spacing: number }} Font */

/** @type {Set<() => void>} */
const mounted = new Set();
/** @type {Set<() => void>} */
const pending = new Set();

// Every resized text reads its style before the first one is written, so a
// page of names takes one layout.
/** @param {() => void} render */
function schedule(render) {
  if (pending.size === 0) {
    queueMicrotask(() => {
      const renders = [...pending];
      pending.clear();
      for (const run of renders) run();
    });
  }
  pending.add(render);
}

function handleFontsLoaded() {
  for (const update of mounted) update();
}

/**
 * Calls `update` each time fonts arrive: text measured before has another
 * width then, in a box that may keep its own.
 * @param {() => void} update
 * @returns {() => void}
 */
export function onFontsLoaded(update) {
  if (mounted.size === 0) {
    document.fonts?.addEventListener("loadingdone", handleFontsLoaded);
  }
  mounted.add(update);
  return () => {
    mounted.delete(update);
    if (mounted.size === 0) {
      document.fonts?.removeEventListener("loadingdone", handleFontsLoaded);
    }
  };
}

/**
 * @param {CSSStyleDeclaration} style
 * @returns {Font}
 */
function readFont(style) {
  return {
    // Chrome's `font` shorthand is empty in forced colors.
    font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
    spacing: Number.parseFloat(style.letterSpacing) || 0,
  };
}

/**
 * The width of the content box, as `contentRect` has it.
 * @param {CSSStyleDeclaration} style
 */
function readRoom(style) {
  const width = Number.parseFloat(style.width);
  if (style.boxSizing !== "border-box") return width;
  return [
    style.paddingLeft,
    style.paddingRight,
    style.borderLeftWidth,
    style.borderRightWidth,
  ].reduce((rest, edge) => rest - (Number.parseFloat(edge) || 0), width);
}

/**
 * @param {Font} font
 * @returns {(text: string) => number}
 */
function createMeasure({ font, spacing }) {
  const context = /** @type {CanvasRenderingContext2D} */ (pen);
  /** @type {Map<string, number>} */
  const widths = new Map();
  return (text) => {
    let width = widths.get(text);
    if (width === undefined) {
      // All texts share the canvas, and a caller can keep this function.
      context.font = font;
      width = context.measureText(text).width + spacing * text.length;
      widths.set(text, width);
    }
    return width;
  };
}

/**
 * Measures text as `node` would show it, on one line.
 * @param {HTMLElement} node
 * @returns {(text: string) => number}
 */
export function createTextMeasure(node) {
  pen ??= document.createElement("canvas").getContext("2d");
  return pen ? createMeasure(readFont(getComputedStyle(node))) : () => 0;
}

/**
 * @param {string} className
 * @param {string} [text]
 */
function createSpan(className, text = "") {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

/**
 * Hides the middle of a single line of text that doesn't fit, with dots in
 * its place. All of the text stays in the page once, so copying it, find in
 * page and screen readers get the whole text.
 *
 * It takes plain text, or plain text in a `<bdi>`. With another element in
 * it, the CSS cut at the end stays.
 * @param {HTMLElement} node
 * @param {{ enabled?: boolean; from?: string | number }} [options]
 */
export function clampMiddle(node, options = {}) {
  let { enabled = true, from } = options;
  let room = 0;
  /** Whether the page shows all of the text now. */
  let fitsNow = false;
  let frame = 0;
  /** @type {Font} */
  let font = { font: "", spacing: 0 };
  /** What the cut copy shows now. */
  let shown = "";
  /** @type {Map<Text, string>} */
  const moved = new Map();
  /** @type {null | HTMLElement} */
  let copy = null;
  /** @type {null | HTMLElement} */
  let rest = null;
  /** @type {null | (() => void)} */
  let stop = null;
  /** @type {null | MutationObserver} */
  let mutations = null;

  /** @returns {Text[] | null} The text nodes, or `null` with an element between them */
  function findTexts() {
    /** @param {Element} parent */
    const elements = (parent) =>
      [...parent.children].filter((child) => child !== copy && child !== rest);
    let children = elements(node);
    /** @type {Element} */
    let root = node;
    if (children.length === 1 && children[0].tagName === "BDI") {
      root = children[0];
      children = elements(root);
    }
    if (children.length > 0) return null;
    return /** @type {Text[]} */ (
      [...root.childNodes].filter(
        (child) =>
          child.nodeType === Node.TEXT_NODE &&
          /** @type {Text} */ (child).data !== "",
      )
    );
  }

  /** @param {Text} text */
  function readText(text) {
    return (text.data === MOVED && moved.get(text)) || text.data;
  }

  function restore() {
    for (const [text, data] of moved) {
      if (text.data === MOVED) text.data = data;
    }
    moved.clear();
    copy?.remove();
    rest?.remove();
    node.removeAttribute("data-ccs-cut");
    shown = "";
  }

  function render() {
    if (!stop || room === 0) return;
    const texts = findTexts();
    const text = (texts ?? [])
      .map(readText)
      .join("")
      .replace(/[ \t\n\r\f]+/g, " ")
      .trim();
    const measure = createMeasure(font);
    const dots = measure("…");
    // Each piece on its own: letters don't move closer across the dots.
    /** @param {string[]} pieces */
    const widthOf = (pieces) =>
      pieces.reduce(
        (sum, piece) => sum + measure(piece),
        dots * (pieces.length - 1),
      );
    const cuts = fitsNow
      ? []
      : cutText(text, (pieces) => widthOf(pieces) <= room + ROUNDING, from);

    if (!texts || cuts.length === 0) {
      restore();
    } else {
      fitsNow = false;
      for (const node of texts) {
        if (node.data === MOVED) continue;
        moved.set(node, node.data);
        node.data = MOVED;
      }
      const now = JSON.stringify([text, cuts]);
      if (shown !== now || !copy?.isConnected) {
        shown = now;
        copy ??= document.createElement("bdi");
        rest ??= createSpan("bx--text-truncate__rest");
        /** @type {Array<string | HTMLElement>} */
        const parts = [];
        const pieces = [];
        let at = 0;
        for (const [start, end] of cuts) {
          pieces.push(text.slice(at, start));
          parts.push(
            text.slice(at, start),
            createSpan("bx--text-truncate__cut", text.slice(start, end)),
            createSpan("bx--text-truncate__dots"),
          );
          at = end;
        }
        pieces.push(text.slice(at));
        parts.push(text.slice(at));
        copy.replaceChildren(...parts);
        // Keeps the width that a container sized by its content gives it.
        rest.style.width = `${measure(text) - widthOf(pieces)}px`;
        node.append(copy, rest);
        node.setAttribute("data-ccs-cut", "");
      }
    }
    // Its own changes.
    mutations?.takeRecords();
  }

  // The canvas gives Arabic letters the spacing that the page leaves out, so
  // a box as wide as its text would look too narrow for it.
  function readFits() {
    if (moved.size > 0) return false;
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().width <= room + PAGE_ROUNDING;
  }

  /** @param {number} [width] The room, when the caller knows it */
  function update(width) {
    cancelAnimationFrame(frame);
    const style = getComputedStyle(node);
    font = readFont(style);
    // The last one is old when a new font or text changed the box. While the
    // text is hidden it's 0, and the style has the width that CSS asks for.
    room = width ?? (room && (readRoom(style) || room));
    fitsNow = readFits();
    schedule(render);
  }

  function start() {
    pen ??= document.createElement("canvas").getContext("2d");
    if (stop || !pen) return;
    const stopResize = observeResize(node, ({ contentRect }) => {
      // More of the text can make a box of its own width a fraction of a pixel
      // wider, which the browser reports as a ResizeObserver loop.
      if (moved.size > 0 && contentRect.width > room) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => update(contentRect.width));
      } else {
        update(contentRect.width);
      }
    });
    const stopFonts = onFontsLoaded(() => update());
    mutations = new MutationObserver(() => update());
    mutations.observe(node, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    stop = () => {
      stopResize();
      stopFonts();
      mutations?.disconnect();
      pending.delete(render);
      cancelAnimationFrame(frame);
      stop = null;
    };
  }

  if (enabled) start();

  return {
    /** @param {{ enabled?: boolean; from?: string | number }} [next] */
    update(next = {}) {
      const changed = next.from !== from;
      ({ enabled = true, from } = next);
      if (!enabled) {
        stop?.();
        restore();
      } else if (!stop) {
        start();
      } else if (changed) {
        schedule(render);
      }
    },
    destroy() {
      stop?.();
    },
  };
}
