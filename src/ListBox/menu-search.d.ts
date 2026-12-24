import type { ItemSearchResult } from "../utils/match-words.js";

/** The recent items in the order of `recentIds`, or `null` without any. */
export function pickRecent<Item extends { id: unknown }>(
  items: ReadonlyArray<Item>,
  recentIds: ReadonlyArray<unknown> | undefined,
): Set<Item> | null;

/** The characters of an item's name that the search found. */
export function foundIndices<Item>(
  found: ItemSearchResult<Item> | null,
  item: Item,
): number[];

/** Whether a menu header names the items' own `group`. */
export function isItemGroup(header: {
  group: string;
  items: ReadonlyArray<{ group?: string }>;
}): boolean;
