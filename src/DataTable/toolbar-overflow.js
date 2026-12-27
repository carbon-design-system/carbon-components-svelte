// @ts-check

/**
 * Room, in pixels, that a collapsed toolbar must have beyond what its
 * content needs before the content leaves the popover. The toolbar then
 * collapses at one width and expands at a larger one, so a width near the
 * boundary does not toggle it on every resize.
 */
export const TOOLBAR_EXPAND_MARGIN_PX = 16;

/**
 * Whether a `Toolbar` with `overflow="popover"` shows its `ToolbarContent`
 * in the popover. The content collapses as one item, once the row
 * no longer fits; the other controls in the row, such as a persistent
 * search, never collapse and keep their minimum width.
 *
 * Pure arithmetic over sizes measured earlier, so a resize that calls it
 * every frame cannot force a layout.
 *
 * @param {object} options
 * @param {number} options.available - The toolbar's inline size.
 * @param {ReadonlyArray<number>} options.reserved - The minimum inline size of each other control in the row.
 * @param {number} options.content - The content's inline size on one row, as last measured there. `0` until it is measured.
 * @param {boolean} options.collapsed - Whether the content is in the popover now.
 * @returns {boolean}
 */
export function shouldCollapseToolbar({
  available,
  reserved,
  content,
  collapsed,
}) {
  if (content <= 0) return false;
  const needed = reserved.reduce((sum, width) => sum + width, 0) + content;
  return (
    needed > (collapsed ? available - TOOLBAR_EXPAND_MARGIN_PX : available)
  );
}
