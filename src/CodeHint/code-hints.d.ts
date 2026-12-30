export interface CodeHintItem {
  text: string;
  secondary?: string;
  group?: string | { code: string };
  code?: string;
  description?: string;
  insertText?: string;
}

export interface CodeHintPlace {
  /** The whole code. */
  code: string;
  /** The line up to the word. */
  before: string;
  /** What is typed of the word, up to the caret. */
  word: string;
  /** From 1. */
  line: number;
  /** Where the word starts, from 1. */
  column: number;
  /** The offsets of the word. */
  start: number;
  end: number;
}

export interface CodeHintRow<Item> {
  item: Item;
  /** The letters of `text` that the word has. */
  indices: number[];
  /** Counts on through the groups. */
  index: number;
}

export function placeAt(code: string, offset: number): CodeHintPlace;

/** Whether typing up to here opens the list. */
export function opensAt(place: CodeHintPlace, openAfter: string): boolean;

/**
 * The items that have the letters of `word` in order. The best stands first,
 * in its group and with it. None when the only one is written.
 */
export function rankHints<Item extends CodeHintItem>(
  items: ReadonlyArray<Item>,
  word: string,
): { heading: string; isCode: boolean; rows: CodeHintRow<Item>[] }[];
