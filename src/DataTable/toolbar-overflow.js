// @ts-check
import { fitActionBar } from "../ActionBar/action-bar-fit.js";

/**
 * Room, in pixels, that a collapsed toolbar must have beyond what its
 * content needs before the content leaves the popover. The toolbar then
 * collapses at one width and expands at a larger one, so a width near the
 * boundary does not toggle it on every resize.
 */
export const TOOLBAR_EXPAND_MARGIN_PX = 16;

/**
 * Whether a `Toolbar` with `overflow="popover"` shows its `ToolbarContent`
 * in the popover. The content collapses as one item, by the rule
 * `ActionBar` collapses its buttons by; the other controls in the row, such
 * as a persistent search, never collapse and keep their minimum width.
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
  /** @type {import("../ActionBar/action-bar-fit.js").FitEntry[]} */
  const entries = reserved.map((width, index) => ({
    id: `reserved-${index}`,
    kind: "item",
    width,
    priority: 0,
    pinned: true,
  }));
  entries.push({
    id: "content",
    kind: "item",
    width: content,
    priority: 0,
    pinned: false,
  });
  const hidden = fitActionBar({
    entries,
    available: collapsed ? available - TOOLBAR_EXPAND_MARGIN_PX : available,
    // The content collapses whole, so the trigger never shares the row
    // with it.
    moreWidth: 0,
  });
  return hidden.has("content");
}
