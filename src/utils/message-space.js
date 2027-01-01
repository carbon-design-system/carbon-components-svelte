// @ts-check

const HELPER = ".bx--form__helper-text";
// Not one field: a text of its own says nothing about the fields in it.
const FIELDS =
  ".bx--form-section__fields, .bx--field-repeater, .bx--field-repeater__fields, .bx--schema-fields__group";

/**
 * Marks the element around a helper text that gives its place to a message,
 * which CSS can't see. That message keeps the space of the text; others use the
 * gap under the field.
 * @type {import("svelte/action").Action<HTMLElement>}
 */
export function messageSpace(node) {
  const observer = new MutationObserver((records) => {
    for (const { target, removedNodes } of records) {
      if (!(target instanceof Element) || target.matches(FIELDS)) continue;
      for (const removed of removedNodes) {
        if (removed instanceof Element && removed.matches(HELPER)) {
          target.setAttribute("data-keeps-message-space", "");
        }
      }
    }
  });
  observer.observe(node, { childList: true, subtree: true });
  return { destroy: () => observer.disconnect() };
}
