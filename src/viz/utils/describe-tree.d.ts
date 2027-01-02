import type { FoldNode } from "./fold-tree.js";

/** What a screen reader hears about a chart of a tree. */
export type TreeWords = {
  size: (count: number, levels: number, locale?: string) => string;
  /** The names that nothing is above. */
  top: (names: string) => string;
  level: (level: number) => string;
  expanded: string;
  collapsed: string;
  selected: string;
};

export const TREE_WORDS: TreeWords;

/** The same for an org chart. */
export type OrgWords = TreeWords & {
  reportsTo: (name: string) => string;
  /** How many people report to someone. */
  reports: (count: number, locale?: string) => string;
};

export const ORG_WORDS: OrgWords;

/** How large a tree is, and that with what is at the top. */
export function describeTree<T>(
  nodes: ReadonlyArray<FoldNode<T>>,
  nameOf: (node: FoldNode<T>) => string,
  words: TreeWords,
  locale?: string,
): { size: string; summary: string };
