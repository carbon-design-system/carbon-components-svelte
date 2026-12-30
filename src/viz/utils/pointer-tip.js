// @ts-check

/** From the middle of the pointer to the tooltip above or below it. */
const REACH = 12;

/**
 * Where a tooltip that follows the pointer stands in the drawing.
 * @param {MouseEvent & { currentTarget: Element }} event
 * @returns {Pick<import("../Chart/context.js").ChartTip, "x" | "y">}
 */
export function pointerTip({ currentTarget, clientX, clientY }) {
  const svg = /** @type {SVGElement} */ (currentTarget).ownerSVGElement;
  const box = (svg ?? currentTarget).getBoundingClientRect();
  const y = clientY - box.top;
  return {
    x: (clientX - box.left) / (box.width || 1),
    y: [y - REACH, y + REACH],
  };
}
