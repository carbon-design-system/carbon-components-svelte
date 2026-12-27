export type ImageGesturesOptions = {
  /**
   * Move what is in view by `dx` and `dy` pixels, then multiply the zoom by
   * `factor`, around the point `at` in pixels from the node's corner.
   */
  onMove: (move: {
    dx: number;
    dy: number;
    factor: number;
    at: { x: number; y: number };
  }) => void;
};

/**
 * Drag to move, pinch or Ctrl with the wheel to zoom. The plain wheel is left
 * to the page. A press that moved is no click, so a button in `node` can
 * start a drag.
 */
export function imageGestures(
  node: HTMLElement,
  options: ImageGesturesOptions,
): { update: (options: ImageGesturesOptions) => void; destroy: () => void };
