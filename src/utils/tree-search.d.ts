type TreeNodeLike = {
  id: string | number;
  text?: unknown;
  nodes?: ReadonlyArray<TreeNodeLike>;
};

export type TreeSearch = {
  /** The matches, from top to bottom. */
  ids: Array<string | number>;
  /** Where each match is in its text. */
  ranges: Map<string | number, [start: number, end: number]>;
  /** How many matches each branch has inside. */
  inside: Map<string | number, number>;
  /** The first match from the start node, or else the first one. */
  firstId: string | number | null;
};

/** Where `query` is in `text`. Case and accents don't matter. */
export function findText(
  text: string,
  query: string,
): [start: number, end: number] | null;

export function searchTree(
  nodes: ReadonlyArray<TreeNodeLike>,
  query: string,
  startId?: string | number,
): TreeSearch;
