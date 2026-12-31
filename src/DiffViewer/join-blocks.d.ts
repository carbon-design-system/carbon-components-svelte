import type { DiffBlock } from "../utils/diff-lines.js";

/**
 * Join changes that stand apart only because an equal line between them, such
 * as an empty one, can be matched in two ways. git does the same. The number
 * of changed lines stays.
 */
export function joinBlocks(
  a: ReadonlyArray<string>,
  b: ReadonlyArray<string>,
  blocks: ReadonlyArray<DiffBlock>,
): DiffBlock[];
