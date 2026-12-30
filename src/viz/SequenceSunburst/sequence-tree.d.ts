export type SequenceOptions<T> = {
  /** The steps of a way, in order, or a text of them. */
  steps: (
    row: T,
    index: number,
  ) => ReadonlyArray<string | number> | string | null | undefined;
  /** How many took it. Defaults to one. */
  value?: (row: T, index: number) => number | null | undefined;
  /** Between the steps of a text, and in an id. */
  separator: string;
  /** A way with one of these steps counts for nothing. */
  hidden: ReadonlySet<string>;
};

export type SequenceNode<T> = {
  /** The steps up to here. */
  id: string;
  parent: string | null;
  step: string;
  path: string[];
  /** How many came this way. */
  value: number;
  /** How many of them went no further. */
  stopped: number;
  rows: T[];
};

/** The id of the node that stands for every way. */
export const ALL: string;

/** A node for each way that starts the same, after the one before it. */
export function sequenceTree<T>(
  rows: ReadonlyArray<T>,
  options: SequenceOptions<T>,
): ReadonlyArray<SequenceNode<T>>;
