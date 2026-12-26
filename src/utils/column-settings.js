// @ts-check

/**
 * @typedef {{ key: string; columnHidden?: boolean; columnPinned?: string; empty?: boolean; [key: string]: unknown }} ColumnHeader
 * @typedef {object} ColumnSettings
 * @property {string[]} order - Header keys in display order
 * @property {string[]} hidden - Keys of hidden columns
 * @property {{ start: string[]; end: string[] }} [pinned] - Keys of the columns pinned to each edge. Without it, each header keeps its own `columnPinned`.
 */

/**
 * Convert a header array into a serializable settings object: key order, and
 * which keys are hidden or pinned. Other header fields (including functions
 * like `display`/`sort`) are dropped, so the result can be persisted as JSON.
 * @param {ReadonlyArray<ColumnHeader>} headers
 * @returns {ColumnSettings}
 */
export function toColumnSettings(headers) {
  /** @param {(header: ColumnHeader) => boolean} test */
  const keys = (test) => headers.filter(test).map((header) => header.key);
  return {
    order: keys(() => true),
    hidden: keys((header) => header.columnHidden === true),
    pinned: {
      start: keys((header) => header.columnPinned === "start"),
      end: keys((header) => header.columnPinned === "end"),
    },
  };
}

/**
 * Apply a settings object back onto a header array: reorder by
 * `settings.order` (headers missing from `order` keep their relative order,
 * appended after the ordered ones; keys in `order` with no matching header
 * are ignored), set `columnHidden` from `settings.hidden`, and `columnPinned`
 * from `settings.pinned`. A header missing from `order` keeps its own pin.
 * @template {ColumnHeader} Header
 * @param {ReadonlyArray<Header>} headers
 * @param {ColumnSettings} settings
 * @returns {Header[]}
 */
export function applyColumnSettings(headers, settings) {
  const { hidden, order, pinned } = settings;
  const byKey = new Map(headers.map((header) => [header.key, header]));
  const ordered = order
    .map((key) => byKey.get(key))
    .filter((header) => header !== undefined);
  const orderedKeys = new Set(order);
  const remaining = headers.filter((header) => !orderedKeys.has(header.key));

  return [...ordered, ...remaining].map((header) => {
    const next = { ...header, columnHidden: hidden.includes(header.key) };
    if (pinned && orderedKeys.has(header.key)) {
      next.columnPinned = pinned.start.includes(header.key)
        ? "start"
        : pinned.end.includes(header.key)
          ? "end"
          : undefined;
    }
    return next;
  });
}

/**
 * Set `columnHidden` on the header matching `key`. Returns the same array
 * reference when the header is missing or already at the requested state.
 * @template {ColumnHeader} Header
 * @param {ReadonlyArray<Header>} headers
 * @param {string} key
 * @param {boolean} hidden
 * @returns {ReadonlyArray<Header>}
 */
export function setColumnHidden(headers, key, hidden) {
  const index = headers.findIndex((header) => header.key === key);
  if (index === -1 || !!headers[index].columnHidden === hidden) return headers;

  const next = headers.slice();
  next[index] = { ...next[index], columnHidden: hidden };
  return next;
}

/**
 * Pin a column, or unpin it, and put it next to another one. Without `next`
 * it keeps its place in the array.
 * @template {ColumnHeader} Header
 * @param {ReadonlyArray<Header>} headers
 * @param {string} key
 * @param {{ pinned: "start" | "end" | undefined; next?: string; after?: boolean }} place
 * @returns {ReadonlyArray<Header>}
 */
export function moveColumn(headers, key, { pinned, next, after = false }) {
  const header = headers.find((header) => header.key === key);
  if (!header || next === key) return headers;
  const moved =
    header.columnPinned === pinned
      ? header
      : { ...header, columnPinned: pinned };
  if (next === undefined) {
    return headers.map((item) => (item === header ? moved : item));
  }
  const rest = headers.filter((item) => item !== header);
  const index = rest.findIndex((item) => item.key === next);
  if (index === -1) return headers;
  rest.splice(after ? index + 1 : index, 0, moved);
  return rest;
}
