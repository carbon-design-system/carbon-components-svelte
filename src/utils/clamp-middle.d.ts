interface ClampMiddleOptions {
  /** Set to `false` to show the text as it is. */
  enabled?: boolean;
  /** Where the part that matters begins: an index, or the last of a separator. */
  from?: string | number;
}

/** Calls `update` each time fonts arrive. Returns a function that stops it. */
export function onFontsLoaded(update: () => void): () => void;

/** Measures text as `node` would show it, on one line. */
export function createTextMeasure(node: HTMLElement): (text: string) => number;

/**
 * Hides the middle of a single line of text that doesn't fit, with dots in
 * its place. All of the text stays in the page once, so copying it, find in
 * page and screen readers get the whole text.
 */
export function clampMiddle(
  node: HTMLElement,
  options?: ClampMiddleOptions,
): {
  update: (options?: ClampMiddleOptions) => void;
  destroy: () => void;
};
