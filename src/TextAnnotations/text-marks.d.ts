export type TextMark = { start: number; end: number };

export type TextMarkSegment = TextMark & {
  /** `"shared"` where more than one mark stands. */
  kind: "open" | "shared" | "active";
};

/**
 * Cuts marks into parts that don't overlap: two highlights on the same words
 * blend in high contrast.
 */
export function toSegments(
  marks: ReadonlyArray<TextMark>,
  active?: TextMark | null,
): TextMarkSegment[];

export function createTextMarks(): {
  paint(
    segments: ReadonlyArray<TextMarkSegment>,
    toRange: (start: number, end: number) => Range | null,
  ): void;
  clear(): void;
};
