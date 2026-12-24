/**
 * Give a box a tab stop while its content is wider than it, so a keyboard
 * can scroll it.
 */
export function scrollTabStop(node: HTMLElement): { destroy?: () => void };
