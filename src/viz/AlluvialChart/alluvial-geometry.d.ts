/** How wide the bar of a name is, in pixels. */
export const BAR: number;
/** Between two bars of a column. */
export const GAP: number;
/** From a bar to its name. */
export const TO_NAME: number;
/** A name has two lines only beside a bar as high as both. */
export const TWO_LINES: number;

export type FlowNode = {
  name: string;
  column: number;
  /** The larger of what flows in and out. */
  value: number;
  x: number;
  y: number;
  height: number;
  incoming: FlowLink[];
  outgoing: FlowLink[];
};

export type FlowLink = {
  /** Its place in the list of links. */
  index: number;
  source: FlowNode;
  target: FlowNode;
  value: number;
  width: number;
  /** Through a place of its own in each column it skips. */
  path: string;
};

export type Flow = {
  /** Column by column, from top to bottom. */
  nodes: FlowNode[];
  /** Without those that lead back. */
  links: FlowLink[];
  columns: number;
  /** More than asked for when a column has many names. */
  height: number;
};

/**
 * Put names in columns by the longest way to each, with a ribbon for every
 * link. The height of a name goes with what flows through it. A link that
 * skips a column has a place of its own there, so it doesn't run behind a bar.
 * One that leads back can't be drawn from left to right, and is left out.
 */
export function layoutFlow(
  links: ReadonlyArray<{ source: string; target: string; value: number }>,
  size: { width: number; height: number },
): Flow;

/**
 * How much room the names have, and whether the amounts have any beside them.
 */
export function nameRoom(
  flow: Flow,
  width: number,
  widthOf: {
    name: (name: string) => number;
    value: (value: number) => number;
  },
): {
  hasValues: boolean;
  room: (node: { column: number }) => number;
};
