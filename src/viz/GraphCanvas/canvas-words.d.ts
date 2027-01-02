import type { GraphWords } from "../utils/graph.js";

export type CanvasWords = GraphWords & {
  /** Of a node that can be folded. */
  open: string;
  folded: (count: number, locale?: string) => string;
};

export const CANVAS_WORDS: CanvasWords;
