// @ts-check

const NON_TEXT_INPUTS = new Set([
  "file",
  "checkbox",
  "radio",
  "button",
  "submit",
  "reset",
  "image",
]);

/**
 * Whether an event landed in a field that handles text itself: a text input,
 * textarea, or contenteditable region.
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
export function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  if (target.closest("textarea")) return true;
  const input = target.closest("input");
  if (input) return !NON_TEXT_INPUTS.has(input.type);
  const editable = target.closest("[contenteditable]");
  return !!editable && editable.getAttribute("contenteditable") !== "false";
}
