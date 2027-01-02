export type PressDragOptions<Item> = {
  /** Also with a finger. What it presses needs `touch-action: none`. */
  touch?: boolean;
  /**
   * How long a finger rests before it drags, in ms. Until then it scrolls.
   * Set it from the start.
   */
  longPress?: number;
  /** Also scroll sideways near the sides of a scroll area, or only sideways. */
  sideways?: boolean | "only";
  /** What a press is on. `null` or `undefined` starts no drag. */
  onPress: (event: PointerEvent) => Item | null | undefined;
  /** The press has moved far enough to be a drag. */
  onStart?: (item: Item) => void;
  /** Runs in every frame of a drag, with the pointer in the viewport. */
  onMove: (point: { x: number; y: number }, item: Item) => void;
  /** `dropped` is `false` after Escape, and when the drag was taken away. */
  onEnd: (dropped: boolean, item: Item) => void;
};

/** How fast to scroll an area with the pointer at `at`, in px per second. */
export function edgeSpeed(at: number, start: number, end: number): number;

/** Svelte action: a press on something in `node` that becomes a drag. */
export function pressDrag<Item>(
  node: HTMLElement,
  options: PressDragOptions<Item>,
): {
  update: (options: PressDragOptions<Item>) => void;
  destroy: () => void;
};
