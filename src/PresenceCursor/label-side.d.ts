export interface LabelSideInput {
  x: number;
  y: number;
  label: { width: number; height: number };
  /** The box the cursor moves in. */
  area: { width: number; height: number };
}

/**
 * Whether the label stands before the point instead of after it, and above
 * it instead of below. It turns where it would leave the area, unless it
 * has even less room on the other side.
 */
export function labelSide(input: LabelSideInput): {
  before: boolean;
  above: boolean;
};
