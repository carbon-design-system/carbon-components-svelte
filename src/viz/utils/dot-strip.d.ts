export type DotStripInput = {
  values: ReadonlyArray<number | null | undefined>;
  /** Defaults to the extent of the values and the marker. */
  domain?: readonly [number, number];
  /** @default "linear" */
  scale?: "linear" | "log";
  ticks?: ReadonlyArray<number>;
  marker?: number | null;
  highlightAbove?: number;
};

export type DotStripGeometry = {
  /** In ascending order of value. */
  dots: {
    id: number;
    /** Position, 0 to 100. */
    pct: number;
    /** `true` when the value was clamped to an end. */
    outside: boolean;
    highlighted: boolean;
  }[];
  /** The ticks within the domain. */
  ticks: { value: number; pct: number }[];
  /** `null` without a marker, or with one outside the domain. */
  markerPct: number | null;
  /** The smallest and largest value, or `null` without values. */
  extent: [number, number] | null;
};

/**
 * Positions for a strip of dots, as percentages. A value past either end is
 * clamped and flagged, and so is a value of zero or less on a log scale,
 * which has no position there. A domain of one value centers it.
 */
export function getDotStripGeometry(input: DotStripInput): DotStripGeometry;
