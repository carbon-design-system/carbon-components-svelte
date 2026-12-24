export type ItemSearchOptions<Item> = {
  /** The name of an item, as the list shows it. */
  itemToString?: (item: Item) => unknown;
};

export type ItemSearchResult<Item> = {
  /** The items found, best first. */
  items: Item[];
  /**
   * Whether nothing fits the query, and `items` are the ones whose names are
   * similar to it. The list says so in a line above them.
   */
  similar?: boolean;
  /**
   * Ascending character indices in the name of an item that were found, for
   * `highlightSegments`. Called only for the items on screen.
   */
  indices?: (item: Item) => number[];
};

/** Find the items to offer for a query that is not empty. */
export type ItemSearch<Item> = (
  items: ReadonlyArray<Item>,
  query: string,
  options: Required<ItemSearchOptions<Item>>,
) => ItemSearchResult<Item>;

export type MatchWordsOptions<Item> = ItemSearchOptions<Item> & {
  /**
   * More text to search. A hit in the name ranks above a hit in it. Defaults
   * to the `description` and the `group` of the item.
   */
  moreText?: (item: Item) => string | undefined;
};

/**
 * Find items by the words of `query`, in any order, without case or accents.
 * A name that starts with a word ranks above a word that starts with it, then
 * a hit inside a word, then a hit in the description or the group. When nothing fits, the
 * result is up to five names with a typing mistake in the query: one wrong
 * letter in words from 4 letters, two from 8. Two letters that changed places
 * count as one.
 */
export function matchWords<Item extends object>(
  items: ReadonlyArray<Item>,
  query: string,
  options?: MatchWordsOptions<Item>,
): ItemSearchResult<Item>;

/**
 * How many letters are wrong, missing, extra or swapped between `word` and
 * the start of `text` closest to it, or `max + 1` when there are more.
 */
export function mistakes(word: string, text: string, max: number): number;
