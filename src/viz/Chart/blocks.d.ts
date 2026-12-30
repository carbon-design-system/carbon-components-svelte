/** A rectangle that stands for a part of a whole, in pixels of the plot. */
export type ChartBlock = {
  id: string;
  name: string;
  /** What the block writes after its name, or an empty string. */
  text: string;
  /** The value and the share, as the tooltip and a screen reader have them. */
  value: string;
  share: string;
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
