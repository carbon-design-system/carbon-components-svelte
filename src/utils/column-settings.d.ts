export interface ColumnHeader {
  key: string;
  columnHidden?: boolean;
  columnPinned?: string;
  empty?: boolean;
  [key: string]: unknown;
}

export interface ColumnSettings {
  /** Header keys in display order */
  order: string[];
  /** Keys of hidden columns */
  hidden: string[];
  /**
   * Keys of the columns pinned to each edge. Without it, each header keeps
   * its own `columnPinned`.
   */
  pinned?: { start: string[]; end: string[] };
}

/**
 * Convert a header array into a serializable settings object: key order, and
 * which keys are hidden or pinned. Other header fields (including functions
 * like `display`/`sort`) are dropped, so the result can be persisted as JSON.
 */
export function toColumnSettings(
  headers: ReadonlyArray<ColumnHeader>,
): ColumnSettings;

/**
 * Apply a settings object back onto a header array: reorder by
 * `settings.order` (headers missing from `order` keep their relative order,
 * appended after the ordered ones; keys in `order` with no matching header
 * are ignored), set `columnHidden` from `settings.hidden`, and `columnPinned`
 * from `settings.pinned`. A header missing from `order` keeps its own pin.
 */
export function applyColumnSettings<Header extends ColumnHeader>(
  headers: ReadonlyArray<Header>,
  settings: ColumnSettings,
): Header[];

/**
 * Set `columnHidden` on the header matching `key`. Returns the same array
 * reference when the header is missing or already at the requested state.
 */
export function setColumnHidden<Header extends ColumnHeader>(
  headers: ReadonlyArray<Header>,
  key: string,
  hidden: boolean,
): ReadonlyArray<Header>;

/**
 * Pin a column, or unpin it, and put it next to another one. Without `next`
 * it keeps its place in the array.
 */
export function moveColumn<Header extends ColumnHeader>(
  headers: ReadonlyArray<Header>,
  key: string,
  place: {
    pinned: "start" | "end" | undefined;
    next?: string;
    after?: boolean;
  },
): ReadonlyArray<Header>;
