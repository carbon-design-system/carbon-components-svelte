// @ts-check
// A chart that fills the screen, shared by `Chart` and `ChartFrame`.

/**
 * Enter fullscreen, or leave it.
 * @param {HTMLElement | null} figure
 */
export function toggleFullscreen(figure) {
  if (!figure) return;
  if (document.fullscreenElement === figure) document.exitFullscreen();
  else figure.requestFullscreen?.();
}

/**
 * The height the title, the toolbar and the legend leave of the screen. The
 * plot and the table are left out, so the measure holds in table view too,
 * where the plot is hidden. Call it once the fullscreen styles are on.
 * @param {HTMLElement} figure
 * @param {HTMLElement} plot
 * @returns {number}
 */
export function heightLeft(figure, plot) {
  const { paddingTop, paddingBottom } = getComputedStyle(figure);
  let chrome =
    (Number.parseFloat(paddingTop) || 0) +
    (Number.parseFloat(paddingBottom) || 0);
  for (const child of figure.children) {
    if (child === plot || child.classList.contains("bx--viz-chart__table"))
      continue;
    // Beside the plot, or below one that is as wide as the screen.
    if (
      figure.classList.contains("bx--viz-chart--beside") &&
      child.classList.contains("bx--viz-legend")
    )
      continue;
    const { position, marginTop, marginBottom } = getComputedStyle(child);
    if (position === "absolute") continue;
    chrome +=
      /** @type {HTMLElement} */ (child).offsetHeight +
      (Number.parseFloat(marginTop) || 0) +
      (Number.parseFloat(marginBottom) || 0);
  }
  return Math.max(200, Math.floor(window.innerHeight - chrome));
}
