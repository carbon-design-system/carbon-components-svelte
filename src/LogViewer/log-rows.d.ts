/** The levels a log can show, most severe first. */
export const LOG_LEVELS: readonly ["error", "warn", "info", "debug"];

/** One line of an item. An item with a stack trace has several. */
export type LogRow<Item extends { text: string }> = {
  /** Stays the same while the item is in the log. */
  key: number;
  item: Item;
  text: string;
  /** Whether it is the item's first line. */
  first: boolean;
  /** Whether it is the item's last line. */
  last: boolean;
};

/**
 * The rows of a log's items, kept from one update to the next: a log grows at
 * its end and may lose its oldest items, so only the new ones are split.
 */
export function createLogRows<Item extends { text: string }>(): (
  items: ReadonlyArray<Item>,
) => LogRow<Item>[];
