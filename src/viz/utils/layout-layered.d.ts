export type LayeredOptions = {
  nodeWidth: number;
  nodeHeight: number;
  /** Set to `true` for ranks that run down, and not to the right. */
  isVertical?: boolean;
  /** The least between two ranks, in pixels. */
  gap?: number;
  /** The ids of the nodes whose followers are folded away. */
  collapsed?: ReadonlyArray<string>;
  /** Defaults to the lanes of the nodes, in their order. */
  lanes?: ReadonlyArray<string>;
};

export type LayeredNode = {
  id: string;
  rank: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** How many nodes can only be reached through it. */
  under: number;
  /** How many nodes it hides now. */
  hidden: number;
  isFolded: boolean;
};

export type LayeredLink = {
  source: string;
  target: string;
  /** Whether it leads to an earlier rank, or to its own node. */
  isBack: boolean;
  /** The corners of its line, from the source to the target. */
  points: Array<{ x: number; y: number }>;
};

export type Layered = {
  /** Rank by rank, without those that are folded away. */
  nodes: LayeredNode[];
  links: LayeredLink[];
  lanes: Array<{
    key: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
  width: number;
  height: number;
};

/**
 * Put nodes in ranks by the longest way to each. A link that would close a
 * circle runs back. Lines turn between two ranks only, so none is behind a
 * node, and lines that have nothing to do with each other don't share a turn.
 */
export function layoutLayered(
  nodes: ReadonlyArray<{ id: string; lane?: string }>,
  /** One for each pair. */
  links: ReadonlyArray<{ source: string; target: string }>,
  options: LayeredOptions,
): Layered;
