import type { ChartTip } from "../Chart/context.js";

/** Where a tooltip that follows the pointer stands in the drawing. */
export function pointerTip(
  event: MouseEvent & { currentTarget: Element },
): Pick<ChartTip, "x" | "y">;
