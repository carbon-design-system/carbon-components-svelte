// @ts-check

import { resolveControl } from "../ErrorSummary/focus-field.js";

/**
 * The first control marked `aria-invalid="true"` that can take focus.
 *
 * @param {ReadonlyArray<HTMLElement>} roots
 * @returns {HTMLElement | null}
 */
export function firstInvalidControl(roots) {
  for (const root of roots) {
    for (const node of root.querySelectorAll('[aria-invalid="true"]')) {
      if (node.matches(":disabled") || node.closest("[hidden], [inert]")) {
        continue;
      }
      const control = resolveControl(/** @type {HTMLElement} */ (node));
      if (control) return control;
    }
  }
  return null;
}
