// @ts-check
import { isPointerFocus } from "./focus.js";
import { stickyContainer } from "./sticky-stack.js";

/** Pixels between the header and what was scrolled to. */
const GAP = 16;

/**
 * How far down from the top of its scroll container a stuck header reaches.
 * Not where it is now: the end of its section may push it up.
 * @param {HTMLElement} header
 * @param {HTMLElement} scroller
 */
function stuckHeight(header, scroller) {
  const top = Number.parseFloat(getComputedStyle(header).top) || 0;
  const isPage = scroller === document.documentElement;
  // A sticky element stays clear of the padding of a scroll box.
  const padding = isPage
    ? 0
    : Number.parseFloat(getComputedStyle(scroller).paddingTop) || 0;
  return padding + top + header.offsetHeight;
}

/** @type {typeof import("./scroll-below.js").scrollBelow} */
export function scrollBelow(header, target, block) {
  const covered = stuckHeight(header, stickyContainer(header));
  target.style.scrollMarginTop = `${covered + GAP}px`;
  target.scrollIntoView?.({ block });
}

/** @type {typeof import("./scroll-below.js").uncoverFocus} */
export function uncoverFocus(header, target) {
  const scroller = stickyContainer(header);
  const edge =
    scroller === document.documentElement
      ? 0
      : scroller.getBoundingClientRect().top + scroller.clientTop;
  const hidden =
    edge + stuckHeight(header, scroller) - target.getBoundingClientRect().top;
  // A press scrolls nothing, or the pointer would be on something else.
  if (hidden <= 0 || isPointerFocus(target)) return;
  scroller.scrollBy?.({ top: -hidden - GAP, behavior: "instant" });
}
