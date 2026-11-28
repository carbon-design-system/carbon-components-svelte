/**
 * Room, in pixels, that a collapsed toolbar must have beyond what its
 * content needs before the content leaves the popover.
 */
export const TOOLBAR_EXPAND_MARGIN_PX: number;

/**
 * Whether a `Toolbar` with `overflow="popover"` shows its `ToolbarContent`
 * in the popover: the content and the other controls' minimum widths don't
 * fit `available`, or, while collapsed, don't fit it with
 * `TOOLBAR_EXPAND_MARGIN_PX` to spare.
 */
export function shouldCollapseToolbar(options: {
  available: number;
  reserved: ReadonlyArray<number>;
  content: number;
  collapsed: boolean;
}): boolean;
