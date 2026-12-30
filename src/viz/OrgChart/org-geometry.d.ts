import type { FoldNode, TreeItem } from "../utils/fold-tree.js";

/** What an event says about a card. */
export type OrgItem<T> = TreeItem<T> & {
  /** Empty without one, as is `group`. */
  sublabel: string;
  group: string;
};

export type OrgLayoutOptions = {
  cardWidth: number;
  cardHeight: number;
  /** How wide the place is. */
  room: number;
  /** Whether reports who lead no one stand in a column. */
  compact: boolean;
};

export type OrgLayout = {
  width: number;
  height: number;
  /** The corner of each card. One in a column is under its manager, a step in. */
  spots: Array<{ x: number; y: number; isInColumn: boolean }>;
  /** One per card with a manager. */
  links: Array<{ id: string; parentId: string; d: string }>;
};

export const CARD_HEIGHT: number;

/** The height of a card with one line of text. */
export const LOW_CARD_HEIGHT: number;

/** Cards from the top down, or all in a column where that is too wide. */
export function layoutOrg<T>(
  nodes: ReadonlyArray<FoldNode<T>>,
  options: OrgLayoutOptions,
): OrgLayout;
