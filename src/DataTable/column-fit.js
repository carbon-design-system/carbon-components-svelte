// @ts-check

/**
 * The most a column asks for, in pixels, before its text may wrap. Without
 * a limit, one column of long text would push out every other column.
 */
export const COLUMN_TEXT_MAX_PX = 240;

/**
 * Room, in pixels, that must be left over before a column comes back. A
 * table that gets shorter can make the page's scrollbar go, which widens the
 * table again: without the margin it would switch back and forth.
 */
export const COLUMN_RETURN_MARGIN_PX = 16;

/**
 * @typedef {Object} FitColumn
 * @property {string} key
 * @property {number} width - Room the column needs, in pixels.
 * @property {number} [priority] - The highest number leaves first. Without it the column stays.
 */

/**
 * Pick the columns that leave so that the rest fit: the highest `priority`
 * first, and among equals the last one. One column always stays.
 *
 * @param {object} options
 * @param {ReadonlyArray<FitColumn>} options.columns - In order.
 * @param {number} options.available - Room for these columns.
 * @param {ReadonlySet<string>} options.dropped - The columns that are out now.
 * @returns {Set<string>} The keys of the columns that leave.
 */
export function fitColumns({ columns, available, dropped }) {
  const order = columns
    .map((column, index) => ({ ...column, index }))
    .filter((column) => column.priority !== undefined)
    .sort(
      (a, b) => Number(b.priority) - Number(a.priority) || b.index - a.index,
    )
    .slice(0, columns.length - 1);

  /** @param {number} room */
  function leaving(room) {
    let need = columns.reduce((sum, column) => sum + column.width, 0);
    /** @type {Set<string>} */
    const keys = new Set();
    for (const column of order) {
      if (need <= room) break;
      need -= column.width;
      keys.add(column.key);
    }
    return keys;
  }

  const next = leaving(available);
  if (next.size >= dropped.size) return next;
  const cautious = leaving(available - COLUMN_RETURN_MARGIN_PX);
  return new Set(
    [...cautious].filter((key) => next.has(key) || dropped.has(key)),
  );
}

/**
 * Measure the room each header cell's column needs: its content on one line,
 * up to `COLUMN_TEXT_MAX_PX`, or its `width`, and never less than its longest
 * word.
 *
 * Lays the table out twice, so call it when the content changes, not while
 * the table is resized.
 *
 * @param {HTMLTableElement} table
 * @returns {Map<HTMLTableCellElement, number>}
 */
export function measureColumns(table) {
  const scroller = table.parentElement;
  const cells = [...(table.tHead?.rows ?? [])].flatMap((row) => [...row.cells]);
  /** @type {Array<[element: HTMLElement, property: string, value: string]>} */
  const before = [];

  /**
   * @param {HTMLElement} element
   * @param {string} property
   * @param {string} value
   */
  function override(element, property, value) {
    before.push([element, property, element.style.getPropertyValue(property)]);
    element.style.setProperty(property, value);
  }

  const { scrollLeft = 0, scrollTop = 0 } = scroller ?? {};
  // Rows on one line are shorter. The page would lose its scroll position.
  if (scroller) override(scroller, "height", `${scroller.offsetHeight}px`);
  override(table, "table-layout", "auto");
  // A cell across columns, such as an expanded row, says nothing about one.
  for (const cell of table.querySelectorAll(
    ":scope > * > tr > :is(td, th)[colspan]",
  )) {
    override(/** @type {HTMLElement} */ (cell), "max-width", "0");
  }
  // A share of the table would grow with the table.
  for (const element of table.querySelectorAll(
    ":scope > colgroup > col, :scope > thead > tr > th",
  )) {
    const sized = /** @type {HTMLElement} */ (element);
    for (const property of ["width", "min-width"]) {
      if (sized.style.getPropertyValue(property).includes("%")) {
        override(sized, property, "auto");
      }
    }
  }

  // With a sticky header, the table is at least as wide as its box.
  override(table, "min-width", "0");
  override(table, "width", "max-content");
  const oneLine = cells.map((cell) => cell.getBoundingClientRect().width);
  override(table, "width", "min-content");
  const longestWord = cells.map((cell) => cell.getBoundingClientRect().width);

  for (const [element, property, value] of before.reverse()) {
    if (value) element.style.setProperty(property, value);
    else element.style.removeProperty(property);
  }
  if (scroller) {
    scroller.scrollLeft = scrollLeft;
    scroller.scrollTop = scrollTop;
  }

  return new Map(
    cells.map((cell, index) => {
      const { width } = cell.style;
      const isSized = width !== "" && !width.includes("%");
      const wanted = isSized
        ? oneLine[index]
        : Math.min(oneLine[index], COLUMN_TEXT_MAX_PX);
      return [cell, Math.max(longestWord[index], wanted)];
    }),
  );
}
