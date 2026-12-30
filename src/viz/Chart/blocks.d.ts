/** A rectangle that stands for a part of a whole, in pixels of the plot. */
export type ChartBlock = {
  id: string;
  name: string;
  /** A short text, as a share, that the block writes in place of its name. */
  label?: string;
  /** What the block writes after its name, or an empty string. */
  text: string;
  /** The value and the share, as the tooltip and a screen reader have them. */
  value: string;
  share?: string;
  /** The names of the blocks around it, from the outside in. */
  path: ReadonlyArray<string>;
  x: number;
  y: number;
  width: number;
  height: number;
  /** None for the whole, and for a step back up to it. */
  color?: string;
  /** The color of text on it, when it isn't the one of the page. */
  on?: string;
};

/** A name and a value above the blocks that start at `x`. */
export type ChartBlockHead = {
  key: string;
  name: string;
  value: string;
  x: number;
  width: number;
};
