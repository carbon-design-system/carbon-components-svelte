export type TreeSelectNodeId = string | number;

export interface TreeSelectBaseNode {
  id: TreeSelectNodeId;
  disabled?: boolean;
  hasChildren?: boolean;
  nodes?: TreeSelectBaseNode[];
}

export interface TreeSelectRow<T extends TreeSelectBaseNode> {
  node: T;
  /** Zero-based nesting depth */
  depth: number;
  parentId: TreeSelectNodeId | null;
  /** One-based position among siblings */
  posInSet: number;
  /** Number of siblings */
  setSize: number;
  /** Has loaded children, or is a lazy parent */
  expandable: boolean;
  expanded: boolean;
  /** Stands for its whole branch, first in the branch's column */
  whole?: boolean;
}

export interface TreeSelectColumn<T extends TreeSelectBaseNode> {
  parent: T | null;
  rows: Array<TreeSelectRow<T>>;
}

/** Id lookups for the whole tree, with a document-order ordinal per node. */
export function indexTree<T extends TreeSelectBaseNode>(
  nodes: ReadonlyArray<T>,
): {
  byId: Map<TreeSelectNodeId, T>;
  parentById: Map<TreeSelectNodeId, TreeSelectNodeId | null>;
  ordinalById: Map<TreeSelectNodeId, number>;
};

/** Ids from a root down to the parent of `nodeId`. */
export function ancestorIds(
  nodeId: TreeSelectNodeId,
  index: {
    parentById: ReadonlyMap<TreeSelectNodeId, TreeSelectNodeId | null>;
  },
): Array<TreeSelectNodeId>;

export type LeafCount = {
  checked: number;
  /** The nodes without children. A disabled one counts when it is checked. */
  total: number;
  /** `false` while a node in the branch has not loaded. */
  complete: boolean;
};

/** How many nodes without children are checked, for each branch and in all. */
export function countLeaves(
  nodes: ReadonlyArray<TreeSelectBaseNode>,
  checkedIds: ReadonlySet<TreeSelectNodeId>,
): { checked: number; byId: Map<TreeSelectNodeId, LeafCount> };

/** Rows for a list without levels, such as the nodes a search found. */
export function flatRows<T extends TreeSelectBaseNode>(
  nodes: ReadonlyArray<T>,
): Array<TreeSelectRow<T>>;

/** The rows the menu shows: every node whose ancestors are all expanded. */
export function flattenVisible<T extends TreeSelectBaseNode>(
  nodes: ReadonlyArray<T>,
  expanded: ReadonlySet<TreeSelectNodeId>,
): Array<TreeSelectRow<T>>;

/** The columns the menu shows, with one branch open per level. */
export function columnsOf<T extends TreeSelectBaseNode>(
  nodes: ReadonlyArray<T>,
  expanded: ReadonlySet<TreeSelectNodeId>,
  options: { way: ReadonlyArray<TreeSelectNodeId>; whole: boolean },
): {
  columns: Array<TreeSelectColumn<T>>;
  openIds: Array<TreeSelectNodeId>;
};

/** The place of a node's row, or of the row of its whole branch. */
export function selectedRowIndex(
  rows: ReadonlyArray<TreeSelectRow<any>>,
  nodeId: TreeSelectNodeId | undefined,
): number;

/** Overlay lazily loaded children onto a tree without mutating it. */
export function withLoadedChildren<T extends TreeSelectBaseNode>(
  nodes: ReadonlyArray<T>,
  loaded: ReadonlyMap<TreeSelectNodeId, ReadonlyArray<T>>,
): ReadonlyArray<T>;

/** Which checked ids the field reports. */
export function shownCheckedIds(
  checkedIds: ReadonlyArray<TreeSelectNodeId>,
  strategy: "all" | "parent" | "leaf",
  index: {
    byId: ReadonlyMap<TreeSelectNodeId, TreeSelectBaseNode>;
    parentById: ReadonlyMap<TreeSelectNodeId, TreeSelectNodeId | null>;
  },
): Array<TreeSelectNodeId>;

/** Whether two id lists hold the same ids in the same order. */
export function sameIds(
  a: ReadonlyArray<TreeSelectNodeId>,
  b: ReadonlyArray<TreeSelectNodeId>,
): boolean;

/** Ids added to and removed from `prev` to reach `next`. */
export function diffIds(
  prev: ReadonlyArray<TreeSelectNodeId>,
  next: ReadonlyArray<TreeSelectNodeId>,
): {
  added: Array<TreeSelectNodeId>;
  removed: Array<TreeSelectNodeId>;
};

/**
 * Ids that match no node while some lazy parent has not loaded, so they
 * may name a node that is not loaded yet.
 */
export function unresolvedIds(
  ids: ReadonlyArray<TreeSelectNodeId>,
  index: { byId: ReadonlyMap<TreeSelectNodeId, TreeSelectBaseNode> },
  cleared?: ReadonlySet<TreeSelectNodeId>,
): Array<TreeSelectNodeId>;

/** Whether a node is a lazy parent whose children have not loaded. */
export function isUnloaded(node: TreeSelectBaseNode): boolean;
