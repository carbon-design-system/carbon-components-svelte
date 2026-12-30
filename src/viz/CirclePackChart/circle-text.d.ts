/** Between the name and the value, in pixels. */
export const LINE_HEIGHT: number;

/** What a circle has room for, empty for what doesn't fit. */
export function circleText(
  name: string,
  value: string,
  r: number,
  /** How wide a text is. Estimated without it. */
  widthOf?: (text: string) => number,
): { name: string; value: string };
