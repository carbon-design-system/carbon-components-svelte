type Id = string | number;
type TreeMoveNode = {
  id: Id;
  text?: any;
  editText?: string;
  hasChildren?: boolean;
  nodes?: ReadonlyArray<any>;
};

/**
 * `nodes` with one node in another place, for the `move` event of
 * `TreeView`. Branches that don't change keep their reference. Returns
 * `nodes` itself when the node or its new parent isn't there, or when the
 * parent is inside the node.
 */
export function applyTreeMove<Nodes extends ReadonlyArray<TreeMoveNode>>(
  nodes: Nodes,
  move: {
    id: Id;
    /** The new parent, or `null` for the top level. */
    parentId: Id | null;
    /** Its place among the parent's other children. At the end by default. */
    index?: number;
  },
): Nodes;

/** Sorts names as the tree does, with numbers in order. */
export const byName: Intl.Collator;

/** Whether a node can hold others, even with none in it. */
export function isBranch(node: TreeMoveNode): boolean;

/** Where a node goes among nodes that are sorted by name. */
export function indexByName(
  siblings: ReadonlyArray<TreeMoveNode>,
  node: TreeMoveNode,
): number;

/** A row under the pointer. The top level has depth 0. */
export type TreeRow = {
  id: Id;
  branch: boolean;
  open: boolean;
  depth: number;
};

export type TreePlaces = {
  parentIdOf: (id: Id) => Id | null;
  childIdsOf: (id: Id | null) => ReadonlyArray<Id>;
};

export type TreeDrop = {
  parentId: Id | null;
  /** The child it goes before, or `null` for the place its name has. */
  index: number | null;
  /** The line at the row's edge, for a drop between two rows. */
  line: { after: boolean; depth: number } | null;
};

/**
 * What a drop on a row means. With `ordered`, the edges of the row mean next
 * to it. `at` is how far down the row the pointer is, from 0 to 1.
 */
export function dropOnRow(
  row: TreeRow,
  tree: TreePlaces,
  pointer: { at: number; depth: number },
  ordered: boolean,
): TreeDrop;

/** What the part of `TreeView` that moves nodes needs from the tree. */
export type TreeMoveModel = {
  getNode: (id: Id) => (TreeMoveNode & { disabled?: boolean }) | null;
  childrenOf: (id: Id | null) => ReadonlyArray<TreeMoveNode>;
  parentIdOf: (id: Id) => Id | null;
  /** The id after a rename or a move, for ids that hold the name. */
  currentId: (id: Id, parentId: Id | null, others: ReadonlyArray<Id>) => Id;
  /** The node of a row, or `undefined` for another row. */
  idOf: (row: Element) => Id | undefined;
  isOpen: (id: Id) => boolean;
  setOpen: (id: Id, open: boolean) => void;
  /** Dispatches `move`. Resolves to whether it was saved. */
  send: (detail: {
    id: Id;
    parentId: Id | null;
    index: number;
    from: { parentId: Id | null; index: number };
    undo: boolean;
  }) => Promise<boolean> | null;
  refuse: (detail: { id: Id; parentId: Id | null; reason: string }) => void;
  holdsFocus: () => boolean;
  /** Opens the branches around a node, and focuses it. */
  show: (id: Id, focus: boolean) => void;
};
