export type EditType = "move" | "arrange" | "connect" | "add" | "remove";

export type Rows<N, L> = { nodes: ReadonlyArray<N>; links: ReadonlyArray<L> };

type Placed<T> = ReadonlyArray<{ row: T; at: number }>;

export type Edit<N, L> = {
  type: EditType;
  places: ReadonlyArray<{
    id: string;
    from: { x: number; y: number };
    to: { x: number; y: number };
  }>;
  added?: { nodes: Placed<N>; links: Placed<L> };
  removed?: { nodes: Placed<N>; links: Placed<L> };
  /** A move with the keys, which goes on with the next one. */
  isNudge?: boolean;
};

export type ReadRows<N, L> = {
  node: (row: N, index: number) => string;
  link: (row: L, index: number) => string;
  /** The keys of a node's place. */
  x: string;
  y: string;
};

/** Make an edit, or take it back. */
export function applyEdit<N, L>(
  rows: Rows<N, L>,
  edit: Edit<N, L>,
  read: ReadRows<N, L>,
  isBack?: boolean,
): Rows<N, L>;

/** Two moves of the same nodes, one after the other, are one. */
export function joinMoves<N, L>(
  last: Edit<N, L> | undefined,
  next: Edit<N, L>,
): Edit<N, L> | null;
