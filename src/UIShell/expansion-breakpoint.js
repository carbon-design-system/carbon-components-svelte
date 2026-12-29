// @ts-check

/**
 * Default window width (px) at which the UI Shell expands its side nav and
 * hides the hamburger menu. Matches the Carbon `lg` grid breakpoint.
 */
export const EXPANSION_BREAKPOINT = 1056;

/**
 * Whether the window is wide enough for the expanded side nav. The styles
 * switch at 66rem, and `rem` in a media query follows the browser's font
 * size, so with large text the default breakpoint is wider than 1056px.
 *
 * @param {number | undefined} winWidth
 * @param {number} breakpoint
 * @param {boolean} [contained] The width is a `UIShellContainer`'s, which
 * the media query can't see.
 * @returns {boolean}
 */
export function isExpansionWidth(winWidth, breakpoint, contained = false) {
  if (winWidth === undefined || winWidth < breakpoint) return false;
  if (contained || breakpoint !== EXPANSION_BREAKPOINT) return true;
  const below = `(max-width: ${EXPANSION_BREAKPOINT / 16 - 0.02}rem)`;
  return !window.matchMedia?.(below).matches;
}
