import type { FoldNode } from "../utils/fold-tree.js";
import type { LabelMeasure } from "../utils/label-measure.js";

export type TreeLayoutOptions<T> = {
  nameOf: (node: FoldNode<T>) => string;
  widthOf: LabelMeasure;
  /** How wide the place is. A tree that needs more is wider. */
  room: number;
  /** Shared by the names, or 0 for the same line each. */
  height: number;
  /** Whether names without anything below them all stand in the last column. */
  isAligned: boolean;
};

export type TreeSpot = {
  /** Cut when it is very long. */
  name: string;
  width: number;
  x: number;
  y: number;
  /** The middle of the dot, for a node with children. */
  dot: number;
};

export type TreeLayout = {
  width: number;
  height: number;
  /** One per node. */
  spots: TreeSpot[];
  /** One per node with a parent, with its id. */
  links: Array<{ id: string; d: string }>;
};

/** The height of a name. */
export const LINE: number;

/** The radius of the dot after a name. */
export const DOT: number;

/** From the middle of a dot to the count after it. */
export const TO_COUNT: number;

/** Each level as a column of names, with square lines between them. */
export function layoutTree<T>(
  nodes: ReadonlyArray<FoldNode<T>>,
  options: TreeLayoutOptions<T>,
): TreeLayout;
