import type { AnsiRun } from "./ansi.js";

/** The levels a log can show, most severe first. */
export const LOG_LEVELS: readonly ["error", "warn", "info", "debug"];

type ItemLike = { text: string; level?: string; source?: string };

/** One line of an item. An item with a stack trace has several. */
export type LogRow<Item extends ItemLike> = {
  /** Stays the same while the item is in the log. */
  key: number;
  item: Item;
  /** Without the codes of a terminal. */
  text: string;
  /** The places in `text` that a terminal shows in a color, bold or dim. */
  runs: ReadonlyArray<AnsiRun>;
  /** Whether it is the item's first line. */
  first: boolean;
  /** Whether it is the item's last line. */
  last: boolean;
};

export type LogViewOptions<Item extends ItemLike> = {
  filter?: (item: Item) => boolean;
  minLevel?: string;
  searchText?: string;
  matchesOnly?: boolean;
  /** Whether equal items after each other are one row. */
  collapse?: boolean;
};

/** Two or more equal items after each other, of those that show. */
export type LogRepeat<Item extends ItemLike> = {
  count: number;
  last: Item;
  /** Whether each has a row. */
  open: boolean;
};

export type LogViewState<Item extends ItemLike> = {
  /** The lines that show. */
  rows: LogRow<Item>[];
  /** The items with the search text that the filter and level let through. */
  matches: Item[];
  /** By the first item of each, with `collapse`. */
  repeats: Map<Item, LogRepeat<Item>>;
  /** Of the items that the filter lets through. */
  levelCounts: { error: number; warn: number; info: number; debug: number };
  /** Whether the last update brought another log, not more of the same. */
  replaced: boolean;
  /** Whether another filter changed what shows of the items that stayed. */
  refiltered: boolean;
};

export type LogView<Item extends ItemLike> = {
  /**
   * Take the items and what to show of them. A log grows at its end and may
   * lose its oldest items, so only the new ones are split and searched.
   */
  update(
    items: ReadonlyArray<Item>,
    options?: LogViewOptions<Item>,
  ): LogViewState<Item>;
  /** The match at `item`, or else the first one below, or else above it. */
  closestMatch(item: Item): Item | null;
  /** The same for an item that shows. */
  closestShown(item: Item): Item | null;
  has(item: Item): boolean;
  /** The item whose row stands for `item`: itself, or the first equal one. */
  lead(item: Item): Item | null;
  /** Open or close the equal items `item` is one of, for the next update. */
  toggle(item: Item): void;
  /**
   * Open the equal items that only some are of, from one place in `items` to
   * another, for the next update. The first one shows in the closed row, and
   * so do all of them. Returns whether there is something to update.
   */
  reveal(start: number, end?: number): boolean;
  /** The first line of `item` with the search text. */
  matchRow(item: Item): LogRow<Item> | null;
  /** The items that show, from one place in `items` to another. */
  shown(start?: number, end?: number): Item[];
  /**
   * The item `by` further down, or up, of those that show and pass `test`,
   * or the last one there is.
   */
  stepShown(item: Item, by: number, test: (item: Item) => boolean): Item;
  /** How many items that show are newer than `item`. */
  countAfter(item: Item | undefined): number;
};

/** What a log shows, kept from one update to the next. */
export function createLogView<Item extends ItemLike>(): LogView<Item>;

/** `text` in parts, with the places marked that have `searchText`. */
export function splitMarks(
  text: string,
  searchText: string,
): Array<{ start: number; text: string; mark: boolean }>;
