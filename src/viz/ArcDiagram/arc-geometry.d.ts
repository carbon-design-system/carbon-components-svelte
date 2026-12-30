/** The line of names under the nodes, up to the arcs below it. */
export const NAMES: number;
/** From the middle of a node to its name on the right. */
export const TO_NAME: number;

/** Put the nodes in groups, or those with the most links first. */
export function orderNodes<
  N extends { group: string; links: ReadonlyArray<unknown> },
>(nodes: ReadonlyArray<N>, sort: "none" | "group" | "degree"): N[];

export type ArcOptions = {
  /** Of the nodes, in order. */
  names: ReadonlyArray<string>;
  widthOf: (text: string) => number;
  directed: boolean;
  width: number;
  /** What a fullscreen chart has, or 0 for as high as it gets. */
  height: number;
};

export type ArcLayout = {
  /** Whether the line runs from top to bottom, with the names beside it. */
  isUpright: boolean;
  /** How wide the widest name is. */
  nameRoom: number;
  /** The height of a node when the line runs from top to bottom. */
  row: number;
  /** The place of the line across. */
  line: number;
  /** Where the line starts and ends. */
  ends: [number, number];
  /** Less than there is when the line runs from top to bottom. */
  width: number;
  height: number;
  /** A name has two lines at most, and only beside an upright line. */
  nodes: Array<{ x: number; y: number; lines: string[] }>;
  paths: string[];
};

/**
 * Nodes on a line, with the arcs of links over it. With a direction, those that
 * run back are under it, past the names. When the names have no room side by
 * side, the line runs from top to bottom.
 */
export function layoutArcs(
  /** By the place of their nodes. */
  links: ReadonlyArray<{ source: number; target: number }>,
  options: ArcOptions,
): ArcLayout;
