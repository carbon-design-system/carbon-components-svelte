import type { ChartTip } from "../Chart/context.js";

type Spot = Pick<ChartTip, "x" | "y">;

/** A place in the window as one in the plot, for the tooltip. */
export function plotSpot(
  element: Element,
  x: number,
  y: readonly [number, number],
): Spot;

/** Where a tooltip that follows the pointer stands in the plot. */
export function pointerTip(
  event: MouseEvent & { currentTarget: Element },
): Spot;
