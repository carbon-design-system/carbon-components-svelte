/**
 * Svelte action: line up the end of a header panel with the end of its button.
 * Without a button it does nothing.
 */
export function anchorPanel(
  node: HTMLElement,
  button: HTMLElement | null | undefined,
): { destroy: () => void } | undefined;
