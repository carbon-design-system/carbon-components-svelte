/** What a screen reader hears about a word cloud. */
export type CloudWords = {
  size: (words: number, locale?: string) => string;
  largest: (words: ReadonlyArray<{ text: string; value: string }>) => string;
  selected: string;
};

export const CLOUD_WORDS: CloudWords;

/**
 * How many words there are, and that with the largest and with how many have no
 * room.
 */
export function describeWords(
  all: ReadonlyArray<{ text: string; value: number }>,
  leftOut: string,
  write: (value: number) => string,
  words: CloudWords,
  locale?: string,
): { size: string; summary: string };
