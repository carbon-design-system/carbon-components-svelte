/**
 * The default `changedText`: what the changed description reads and the
 * tooltip shows.
 */
export function defaultChangedText(originalText?: string): string;

/**
 * Whether to show a field's changed marker, and the id of the description
 * that reads it. A disabled field isn't marked; a read-only one is.
 */
export function resolveChanged(options: {
  changed: boolean;
  disabled?: boolean;
  /** The field's `id`. */
  id: string;
}): { showChanged: boolean; changedId: string };

/**
 * Join the changed description into a field's status id: after helper
 * text, before an error or warning.
 */
export function joinChangedDescribedBy(options: {
  /** From `resolveStatusDescribedBy`. */
  statusId: string | undefined;
  showChanged: boolean;
  changedId: string;
  showInvalid: boolean;
  showWarn: boolean;
}): string | undefined;
