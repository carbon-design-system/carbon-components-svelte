export type ChordGroup = {
  name: string;
  /** What it sends, which is how long its part of the circle is. */
  sent: number;
  received: number;
  /** In radians, clockwise from the top. */
  start: number;
  end: number;
};

export type ChordRibbon = {
  /** The place of the name that sends more, which gives the color. */
  source: number;
  target: number;
  /** From the source to the target. */
  forward: number;
  backward: number;
  /** The angles at the source, and at the target. */
  ends: [[number, number], [number, number]];
};

export type Chord = { groups: ChordGroup[]; ribbons: ChordRibbon[] };

/**
 * One part of the circle for each name, as long as what it sends. A ribbon
 * joins two names, and each end is as wide as what that name sends.
 */
export function buildChord(
  /** Clockwise from the top. */
  names: ReadonlyArray<string>,
  links: ReadonlyArray<{ source: string; target: string; value: number }>,
): Chord;

export type CircleOptions = {
  width: number;
  diameter: number;
  widthOf: {
    name: (name: string) => number;
    value: (value: number) => number;
  };
};

export type ChordCircle = {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number;
  /** Whether the amounts have room beside the names. */
  hasValues: boolean;
  /** From the middle of the circle. */
  labels: Array<{
    /** The name in one line or in two. */
    lines: string[];
    x: number;
    y: number;
    anchor: "start" | "end";
  }>;
};

/**
 * The size of the circle and the places of the names around it. A narrow place
 * makes the circle smaller, and not the text.
 */
export function layoutCircle(chord: Chord, options: CircleOptions): ChordCircle;

/** At least 2 px long, so a name that sends nothing has one too. */
export function groupArc(
  group: Pick<ChordGroup, "start" | "end">,
  radius: number,
): string;

/** From one part of the ring through the middle to the other. */
export function ribbonPath(
  ribbon: Pick<ChordRibbon, "source" | "target" | "ends">,
  radius: number,
): string;
