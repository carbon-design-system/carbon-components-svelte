/**
 * The element `node` sticks within at its top edge: its nearest ancestor
 * that clips overflow vertically, or the root element when the page scrolls.
 * An ancestor that only scrolls sideways (`overflow: auto clip`) is not one.
 */
export function stickyContainer(node: HTMLElement): HTMLElement;

/**
 * Add a top-edge sticky element to the stack of its scroll container. A
 * stacked entry sticks below the UI Shell `Header` (when the page scrolls)
 * and below every entry before it. The container publishes the bottom of
 * the lowest entry as `--ccs-sticky-offset`, in pixels, while it holds a
 * stacked entry.
 *
 * `within`: look for the scroll container from this element up.
 * `covers: false`: the entry leaves no room for itself, such as a table's
 * header, which leaves with its table.
 */
export function joinStack(
  node: HTMLElement,
  stacked: boolean,
  onTop: (top: number) => void,
  options?: { within?: HTMLElement; covers?: boolean },
): { update: (stacked: boolean) => void; leave: () => void };
