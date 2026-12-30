// @ts-check

/** From the middle of the pointer to the tooltip above or below it. */
const REACH = 12;

/**
 * A place in the window as one in the plot, for the tooltip.
 * @param {Element} element In the plot.
 * @param {number} x
 * @param {readonly [number, number]} y The top and the bottom of what it points at.
 * @returns {Pick<import("../Chart/context.js").ChartTip, "x" | "y">}
 */
export function plotSpot(element, x, [top, bottom]) {
  const plot = element.closest(".bx--viz-chart__plot") ?? element;
  const box = plot.getBoundingClientRect();
  return {
    x: (x - box.left) / (box.width || 1),
    y: [top - box.top, bottom - box.top],
  };
}

/**
 * Where a tooltip that follows the pointer stands in the plot.
 * @param {MouseEvent & { currentTarget: Element }} event
 */
export function pointerTip({ currentTarget, clientX, clientY }) {
  return plotSpot(currentTarget, clientX, [clientY - REACH, clientY + REACH]);
}
