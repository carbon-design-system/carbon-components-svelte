export type FoldOptions<T> = {
  id: (row: T, index: number) => unknown;
  /** Of a row at the top, `null`, or an id that isn't in the data. */
  parent: (row: T, index: number) => unknown;
  /** The ids whose children are folded away. */
  collapsed: ReadonlyArray<string | number>;
};

export type FoldNode<T> = {
  id: string;
  row: T;
  /** Of the row. */
  index: number;
  parent: FoldNode<T> | null;
  /** None when it is folded. */
  children: FoldNode<T>[];
  depth: number;
  /** How many children it has, folded or not. */
  count: number;
  isFolded: boolean;
};

/** What an event says about a node. */
export type TreeItem<T> = {
  id: string;
  label: string;
  /** The id of the node above, or `null` at the top. */
  parent: string | null;
  /** From 0 at the top. */
  depth: number;
  /** How many children it has, folded or not. */
  count: number;
  datum: T;
  /** Of `datum` in the data. */
  index: number;
};

/** Nodes in reading order, each before what is under it. */
export function foldTree<T>(
  rows: ReadonlyArray<T>,
  options: FoldOptions<T>,
): ReadonlyArray<FoldNode<T>>;

/** What a key does in a tree that grows to the right. */
export function treeKey(
  key: string,
  nodes: ReadonlyArray<{
    id: string;
    parentId: string | null;
    count: number;
    isFolded: boolean;
  }>,
  at: number,
): { to: number } | "fold" | null;
