import type { Accessor } from "./accessor.js";
import type { PartitionItem } from "./partition.js";
import type { VizColor, VizPalette } from "./tokens.js";

export type TreeOptions<T> = {
  id: Accessor<T, string | number>;
  parent: Accessor<T, string | number | null | undefined>;
  value: Accessor<T, number | null | undefined>;
  /** Defaults to the id. */
  label?: Accessor<T, string | number>;
  /** Defaults to the branch, which starts just under the top. */
  group?: Accessor<T, string | number | null | undefined>;
  root: string | number | null;
  sort?: "none" | "value";
  /** Levels below the root. */
  maxDepth?: number;
  hidden: ReadonlySet<string>;
  /**
   * The groups for the legend. By default, those that are drawn when none is
   * hidden.
   */
  listed?: ReadonlySet<string>;
  palette: VizPalette;
  /** Fixed colors by the key or the name of a group. */
  pinned: Record<string, VizColor>;
};

export type TreeNode<T> = {
  /** What an event says about it. */
  item: PartitionItem<T>;
  /** Both edges as percentages of the whole. */
  x0: number;
  x1: number;
  /** Above the root: a step back up. */
  isAbove: boolean;
  /** Its group, or an empty string. */
  key: string;
  color?: string;
  /** The names above it, without the one at the top. */
  path: ReadonlyArray<string>;
};

export type TreeGroup = {
  key: string;
  label: string;
  color: string;
  hidden: boolean;
  /** What it is worth. None when it is hidden or not drawn. */
  amount?: number;
};

export type TreeParts<T> = {
  total: number;
  /** Depth of the deepest node. */
  depth: number;
  /** How many nodes are above the root. */
  ancestors: number;
  /** Whether only one row has no parent. */
  isAlone: boolean;
  /** Whether one node is above all that is drawn: the root, or the only top. */
  hasTop: boolean;
  /** Parents before their children. */
  nodes: ReadonlyArray<TreeNode<T>>;
  keys: ReadonlyArray<string>;
  groups: ReadonlyArray<TreeGroup>;
};

/** Reads a tree out of rows, and lays it out as slices of the whole. */
export function treeParts<T>(
  rows: ReadonlyArray<T>,
  options: TreeOptions<T>,
): TreeParts<T>;

/** The largest child of the node the chart starts from. */
export function largestPart<T>(
  tree: TreeParts<T>,
): PartitionItem<T> | undefined;
