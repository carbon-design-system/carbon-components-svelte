/**
 * The time in ms that the stylesheet uses for a motion step, which a theme
 * can change, for a wait on a CSS transition.
 */
export function durationToken(
  element: Element | null | undefined,
  step: string,
  fallback: number,
): number;
