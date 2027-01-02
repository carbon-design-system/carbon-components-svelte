/** What a screen reader hears about a chart of links between names. */
export type LinkWords = {
  size: (names: number, links: number, locale?: string) => string;
  largest: (source: string, target: string, value: string) => string;
  from: (list: string) => string;
  to: (list: string) => string;
  selected: string;
};

export const LINK_WORDS: LinkWords;

type Link = { source: string; target: string; value: number };

/** How many names and links there are, and that with the largest link. */
export function describeLinks(
  names: number,
  links: ReadonlyArray<Link>,
  write: (value: number) => string,
  words: LinkWords,
  locale?: string,
): { size: string; summary: string };

/** A name with its amount, and what it is linked to, the largest first. */
export function describeEnds(
  node: { name: string; value: number; isSelected: boolean },
  links: ReadonlyArray<Link>,
  write: (value: number) => string,
  words: LinkWords,
): string;
