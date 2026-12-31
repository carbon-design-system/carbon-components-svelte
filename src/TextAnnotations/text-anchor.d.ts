export type TextAnchor = {
  /** Offsets into the text, as of when the words were selected. */
  range: { start: number; end: number };
  /** The words. */
  quote: string;
  /** What stood before them, to tell them from the same words elsewhere. */
  prefix?: string;
  /** What stood after them. */
  suffix?: string;
};

export type TextAnchorPlace = {
  start: number;
  end: number;
  /** `"changed"` when only similar words, or other ones in their place, are left. */
  status: "found" | "changed" | "gone";
  /** Set when nothing is left that tells where the words were. */
  isGuess?: boolean;
};

export function createTextAnchor(
  text: string,
  start: number,
  end: number,
): TextAnchor;

export function findTextAnchor(
  text: string,
  anchor: TextAnchor,
): TextAnchorPlace;
