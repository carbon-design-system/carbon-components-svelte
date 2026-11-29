// @ts-check

import { joinDescribedBy } from "./field-status.js";

/**
 * The default `changedText`: what the changed description reads and the
 * tooltip shows.
 * @param {string} [originalText]
 * @returns {string}
 */
export function defaultChangedText(originalText) {
  return originalText ? `Changed. Original: ${originalText}` : "Changed";
}

/**
 * Whether to show a field's changed marker, and the id of the description
 * that reads it. A disabled field isn't marked; a read-only one is.
 *
 * @param {Object} options
 * @param {boolean} options.changed
 * @param {boolean} [options.disabled=false]
 * @param {string} options.id The field's `id`.
 * @returns {{ showChanged: boolean, changedId: string }}
 */
export function resolveChanged({ changed, disabled = false, id }) {
  return { showChanged: changed && !disabled, changedId: `changed-${id}` };
}

/**
 * Join the changed description into a field's status id: after helper
 * text, before an error or warning.
 *
 * @param {Object} options
 * @param {string | undefined} options.statusId From `resolveStatusDescribedBy`.
 * @param {boolean} options.showChanged
 * @param {string} options.changedId
 * @param {boolean} options.showInvalid
 * @param {boolean} options.showWarn
 * @returns {string | undefined}
 */
export function joinChangedDescribedBy({
  statusId,
  showChanged,
  changedId,
  showInvalid,
  showWarn,
}) {
  if (!showChanged) return statusId;
  return showInvalid || showWarn
    ? joinDescribedBy(changedId, statusId)
    : joinDescribedBy(statusId, changedId);
}
