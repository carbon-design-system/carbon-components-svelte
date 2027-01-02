import type { ReplacedWords, SummaryWords } from "./describe.js";

/**
 * The words of a chart that shows changes: how many there are, then the
 * largest rise and the largest fall, said by `highest` and `lowest`.
 */
export function changeWords(
  changes: ReadonlyArray<{ name: string; change: number }>,
  options: {
    write: (value: number) => string;
    words: Partial<SummaryWords> & Pick<SummaryWords, "size">;
  },
): ReplacedWords;
