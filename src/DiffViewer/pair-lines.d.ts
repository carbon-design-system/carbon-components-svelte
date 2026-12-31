export interface LinePair {
  /** Index of the removed line, unless the added one stands alone. */
  removed: number | undefined;
  /** Index of the added line, unless the removed one stands alone. */
  added: number | undefined;
  /** Whether the second is a version of the first. */
  alike: boolean;
}

/**
 * Put each removed line of a change beside the added line it became, in the
 * order of both. The others stand beside each other from the top.
 */
export function pairLines(
  removed: ReadonlyArray<string>,
  added: ReadonlyArray<string>,
): LinePair[];
