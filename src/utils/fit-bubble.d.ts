/**
 * Svelte action: make a bubble of text as wide as its widest line, with
 * lines of about the same length, while `enabled`.
 */
export function fitBubble(
  node: HTMLElement,
  enabled: boolean,
): {
  update(enabled: boolean): void;
  destroy(): void;
};
