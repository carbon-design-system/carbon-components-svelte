/** A part of a whole, as an arc of a ring. */
export type ChartRingPart = {
  id: string;
  /** The id of the part inside of it, which the arc continues. */
  parent: string | null;
  name: string;
  /** The value and the share, as the tooltip and a screen reader have them. */
  value: string;
  share: string;
  /** The names of the parts inside of it, from the center out. */
  path: ReadonlyArray<string>;
  /** The group whose row in the legend lights it. */
  key: string;
  color?: string;
  /** How far out it is, from 0. */
  ring: number;
  /** Where it starts and ends, as percentages of the turn. */
  x0: number;
  x1: number;
};

/** Rings around a hole, all of the same width. */
export function ringArcs(
  parts: ReadonlyArray<Pick<ChartRingPart, "ring" | "x0" | "x1">>,
  options: {
    /** The diameter. */
    side: number;
    /** The hole as a share of the radius. */
    innerRadius: number;
    /** Whether each ring is lighter than the one inside of it. */
    faded: boolean;
  },
): {
  /** The radius of the hole. */
  hole: number;
  /** One per part, with its middle. */
  arcs: Array<{ d: string; opacity: number; x: number; y: number }>;
};

/** The ids that light up with a part: the way to it from the center. */
export function wayTo(
  parts: ReadonlyArray<ChartRingPart>,
  part: ChartRingPart,
): Set<string>;

/** What the hole has room for. The name goes before the value does. */
export function holeText(
  /** The radius. */
  hole: number,
  /** Zero without a name. */
  nameWidth: number,
  valueWidth: number,
): { hasName: boolean; hasValue: boolean };
