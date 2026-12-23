interface TruncateOptions {
  /**
   * `"front"` keeps the end of the text visible. Wrap the content in
   * `<bdi>` so a leading slash or a trailing period stays in place.
   * `"middle"` keeps the start and the end of plain text.
   */
  clamp?: "end" | "front" | "middle";
  /**
   * Where the part of the text that matters begins: an index, or a
   * separator, whose last occurrence counts. For `clamp: "middle"`.
   */
  clampFrom?: number | string;
  /** Number of visible lines before truncating. Values above 1 use multiline mode (end clamp only). */
  lines?: number;
}

/**
 * Svelte action that truncates text on an element.
 * @param node - The element to truncate
 * @param options - Clamp direction and line count
 * @returns Object with update and destroy methods (options may be undefined when action is updated with no args)
 */
export function truncate(
  node: HTMLElement,
  options?: TruncateOptions,
): {
  update: (options?: TruncateOptions) => void;
  destroy: () => void;
};
