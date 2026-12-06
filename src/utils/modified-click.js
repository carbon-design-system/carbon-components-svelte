// @ts-check

/**
 * True when a click on a link opens it somewhere else: a new tab (Ctrl or
 * Cmd), a new window (Shift) or a download (Alt). The page the link
 * belongs to stays as it is.
 *
 * @param {MouseEvent} event
 * @returns {boolean}
 */
export function isModifiedClick(event) {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}
