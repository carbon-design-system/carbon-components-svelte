/**
 * Svelte action that calls `onHold(true)` when a press starts while the field
 * has the focus, and `onHold(false)` right before its click.
 */
export function holdDuringPress(
  node: HTMLElement,
  onHold: (held: boolean) => void,
): { destroy: () => void };
