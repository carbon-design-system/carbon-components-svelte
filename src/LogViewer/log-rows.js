// @ts-check

/** The levels a log can show, most severe first. */
export const LOG_LEVELS = /** @type {const} */ ([
  "error",
  "warn",
  "info",
  "debug",
]);

const LINE_BREAK = /\r\n|\n|\r/;

/**
 * One line of an item. An item with a stack trace has several.
 * @template {{ text: string }} Item
 * @typedef {object} LogRow
 * @property {number} key - Stays the same while the item is in the log.
 * @property {Item} item
 * @property {string} text
 * @property {boolean} first - Whether it is the item's first line.
 * @property {boolean} last - Whether it is the item's last line.
 */

/**
 * @param {string} text
 * @returns {string[]}
 */
function splitLines(text) {
  const lines = text.split(LINE_BREAK);
  // A line break at the end closes the last line.
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/**
 * The rows of a log's items, kept from one update to the next: a log grows at
 * its end and may lose its oldest items, so only the new ones are split.
 * @template {{ text: string }} Item
 * @returns {(items: ReadonlyArray<Item>) => LogRow<Item>[]}
 */
export function createLogRows() {
  /** @type {Item[]} A copy, so an array changed in place is seen too. */
  let known = [];
  /** @type {LogRow<Item>[]} */
  let rows = [];
  let nextKey = 0;

  /** @param {ReadonlyArray<Item>} items */
  function toRows(items) {
    return items.flatMap((item) =>
      splitLines(String(item.text ?? "")).map((text, index, lines) => ({
        key: nextKey++,
        item,
        text,
        first: index === 0,
        last: index === lines.length - 1,
      })),
    );
  }

  return (items) => {
    const dropped = items.length > 0 ? known.indexOf(items[0]) : -1;
    const kept = known.length - dropped;
    const grew =
      dropped >= 0 &&
      items.length >= kept &&
      known.every((item, i) => i < dropped || items[i - dropped] === item);

    if (grew) {
      const start =
        dropped > 0 ? rows.findIndex((row) => row.item === items[0]) : 0;
      rows = [...rows.slice(start), ...toRows(items.slice(kept))];
    } else {
      rows = toRows(items);
    }
    known = items.slice();
    return rows;
  };
}
