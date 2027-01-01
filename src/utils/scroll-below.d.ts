/**
 * Scroll `target` into view, clear of a sticky `header` of its own. A header
 * with `covers: false` isn't part of `--ccs-sticky-offset`.
 */
export function scrollBelow(
  header: HTMLElement,
  target: HTMLElement,
  block: "center" | "nearest",
): void;

/**
 * Scroll what the keyboard has just focused out from under a sticky `header`,
 * which the browser doesn't know about.
 */
export function uncoverFocus(header: HTMLElement, target: Element): void;
