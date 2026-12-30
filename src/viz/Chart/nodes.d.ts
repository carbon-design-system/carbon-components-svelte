/** A node of a tree, as the keys and the tooltip need it. */
export type ChartNode = {
  id: string;
  parentId: string | null;
  /** How many children it has, folded or not. */
  count: number;
  isFolded: boolean;
  /** What a screen reader hears at it, without its state. */
  stop: ReadonlyArray<string>;
  /** What the tooltip says, for a node whose text is cut. */
  whole?: {
    title: string;
    rows: ReadonlyArray<{ label: string; value: string }>;
  };
};
