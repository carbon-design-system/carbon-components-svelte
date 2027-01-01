// @ts-check

/** Pixels between the header and what was scrolled to. */
const GAP = 16;

/** @type {typeof import("./scroll-below.js").scrollBelow} */
export function scrollBelow(header, target, block) {
  const top = Number.parseFloat(getComputedStyle(header).top) || 0;
  target.style.scrollMarginTop = `${top + header.offsetHeight + GAP}px`;
  target.scrollIntoView?.({ block });
}
