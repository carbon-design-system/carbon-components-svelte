export type UnitSize = "sm" | "md" | "lg";

export type UnitChartInput = {
  /** The number of items. */
  value: number;
  /** How many items are usual. All are when left out. */
  usual?: number | null;
  /** How many of the items, from the end, are outlines. `true` for all. */
  hollow?: number | boolean;
  /** Squares in a row. */
  columns: number;
  /** @default "md" */
  size?: UnitSize;
  /** `true` leaves a gap after every ten, in both directions. */
  grouped?: boolean;
};

export type UnitChartGeometry = {
  width: number;
  height: number;
  /** One path per kind of square. A kind without squares is left out. */
  paths: {
    /** `"usual"`, `"beyond"` or `"missing"`. */
    kind: string;
    hollow: boolean;
    d: string;
  }[];
};

/** A whole number of items, 0 for anything that isn't one. */
export function toCount(value: number | boolean | null | undefined): number;

/** The width of a row of `columns` squares, in pixels. */
export function getRowWidth(
  columns: number,
  size?: UnitSize,
  grouped?: boolean,
): number;

/** The most squares that fit in `width` pixels, at least one. */
export function fitColumns(
  width: number,
  size?: UnitSize,
  grouped?: boolean,
): number;

/**
 * One path for each kind of square: usual or beyond it, solid or hollow, and
 * the places left empty when there are fewer than usual.
 */
export function getUnitChartGeometry(input: UnitChartInput): UnitChartGeometry;
