import type { LinkWords } from "./describe-links.js";

type Read<T> = (row: T, index: number) => unknown;

export type GraphWords = LinkWords & {
  links: (count: number, locale?: string) => string;
  linked: (list: string) => string;
  more: (count: number, locale?: string) => string;
};

export const GRAPH_WORDS: GraphWords;

export type GraphNode<N = unknown, L = unknown> = {
  id: string;
  label: string;
  /** Empty without a group. */
  group: string;
  row: N;
  /** In and out. */
  links: GraphLink<N, L>[];
};

export type GraphLink<N = unknown, L = unknown> = {
  source: GraphNode<N, L>;
  target: GraphNode<N, L>;
  value: number;
  rows: L[];
};

export type Graph<N = unknown, L = unknown> = {
  nodes: GraphNode<N, L>[];
  links: GraphLink<N, L>[];
};

export type ReadGraph<N, L> = {
  id: Read<N>;
  label?: Read<N>;
  group?: Read<N>;
  source: Read<L>;
  target: Read<L>;
  value?: Read<L>;
  directed: boolean;
};

/**
 * Join the nodes with their links. Rows with the same ends are one link, and
 * without a direction so are those that run the other way. A link to a node
 * that isn't there is left out. Without `value` each link is a 1.
 */
export function joinGraph<N, L>(
  rows: ReadonlyArray<N>,
  linkRows: ReadonlyArray<L>,
  read: ReadGraph<N, L>,
): Graph<N, L>;

/** How wide the line of each link is, by its value. */
export function linkWidths(
  links: ReadonlyArray<{ value: number }>,
  /** In pixels. */
  range: readonly [number, number],
): number[];

export type EndOptions<N, L> = {
  directed: boolean;
  write: (value: number) => string;
  words: GraphWords;
  colorOf: (node: GraphNode<N, L>) => string;
  locale?: string;
};

/** The links of a node as the rows of its tooltip. */
export function endRows<N, L>(
  node: GraphNode<N, L>,
  options: EndOptions<N, L>,
): Array<{ label: string; value: string; color?: string }>;

/** What a screen reader hears at a node. */
export function describeNode<N, L>(
  node: GraphNode<N, L>,
  options: {
    directed: boolean;
    isSelected: boolean;
    write: (value: number) => string;
    words: GraphWords;
    locale?: string;
  },
): string;
