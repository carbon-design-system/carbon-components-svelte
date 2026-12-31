/** Run `focus`, which moves focus to `target`, without opening `target`. */
export function keepClosed(target: Element, focus: () => void): void;

/** Whether focus is moving to `node` through `focusClosed`. */
export function isClosedFocus(node: Element | null | undefined): boolean;
