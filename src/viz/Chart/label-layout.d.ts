export type LabelBox = {
  key: string;
  /** Left edge of the preferred place. */
  x: number;
  /** Top edge of the preferred place. */
  y: number;
  width: number;
  height: number;
  /** Higher wins a collision. Default 0. */
  priority?: number;
  /** Other top-left corners to try, in order, before giving up. */
  alternatives?: ReadonlyArray<{ x: number; y: number }>;
};

export type PlacedLabel = {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Whether an alternative place was used. */
  moved: boolean;
};

/**
 * Keep the labels that fit, highest priority first, nudging to an
 * alternative before dropping.
 */
export function placeLabels(
  boxes: ReadonlyArray<LabelBox>,
  options?: {
    bounds?: { x0: number; x1: number; y0: number; y1: number };
    gap?: number;
    /** Boxes no label may lie on. */
    avoid?: ReadonlyArray<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
  },
): PlacedLabel[];

/**
 * Place the labels of vertical rules in rows above the plot, so that no two
 * touch. `connects` is whether the rule can run up to its label.
 */
export function placeMarkerLabels<K>(
  markers: ReadonlyArray<{ key: K; at: number; text: string }>,
  width: number,
  gap?: number,
): {
  rows: number;
  places: Map<
    K,
    { anchor: "start" | "middle" | "end"; row: number; connects: boolean }
  >;
};

type Box = { x: number; y: number; width: number; height: number };

/** Whether two boxes are closer than `gap`. */
export function overlaps(a: Box, b: Box, gap: number): boolean;

/** Whether a box is within `bounds`. */
export function inside(
  box: Box,
  bounds: { x0: number; x1: number; y0: number; y1: number } | undefined,
): boolean;

/**
 * A label cut to its room with an ellipsis, or whole when it fits. Its width
 * is estimated without `widthOf`.
 */
export function fitLabel(
  text: string,
  room: number,
  widthOf?: (text: string) => number,
): string;

/** Estimated width of a label in the 12px label style, with padding. */
export function labelWidth(text: string, glyph?: number): number;
