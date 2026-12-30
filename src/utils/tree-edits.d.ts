type TreeEditNode = {
  id: string | number;
  text?: any;
  editText?: string;
  nodes?: ReadonlyArray<any>;
};

/**
 * `nodes` with the edits that aren't in it yet: a new node at the top of its
 * branch, and the names and deletions a server hasn't confirmed. Branches
 * without an edit keep their reference.
 */
export function applyTreeEdits<T extends TreeEditNode>(
  nodes: ReadonlyArray<T>,
  edits: {
    draft: { parentId: string | number | null; node: T } | null;
    texts: ReadonlyMap<string | number, string>;
    deletedIds: ReadonlySet<string | number>;
  },
): ReadonlyArray<T>;

/** How much of a name to select for a rename: a file's ending stays. */
export function nameEnd(text: string, isBranch: boolean): number;
