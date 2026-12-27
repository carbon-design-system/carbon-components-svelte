// @ts-check
import { deepEqual } from "../utils/deep-equal.js";

/** They belong to the moment, not to the view. */
const NOT_KEPT = new Set(["page", "selectedRowIds"]);

/**
 * A table changes its state in place, as `bind:value={$table.search}` does,
 * and a view must not change with it.
 * @template Value
 * @param {Value} value
 * @returns {Value}
 */
function copy(value) {
  if (Array.isArray(value)) return /** @type {any} */ (value.map(copy));
  if (value === null || typeof value !== "object") return value;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return value;
  return /** @type {any} */ (
    Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, copy(item)]),
    )
  );
}

/**
 * What a view keeps: all but the page and the selection.
 * @template {Record<string, any>} State
 * @param {State} state
 * @returns {Partial<State>}
 */
export function keptState(state) {
  return /** @type {Partial<State>} */ (
    Object.fromEntries(
      Object.entries(state)
        .filter(([key]) => !NOT_KEPT.has(key))
        .map(([key, value]) => [key, copy(value)]),
    )
  );
}

/**
 * The whole state of a view, with what it lacks from the first view.
 * @template {Record<string, any>} State
 * @param {import("./toolbar-views.js").ToolbarView<State>} view
 * @param {ReadonlyArray<import("./toolbar-views.js").ToolbarView<State>>} views
 * @returns {Partial<State>}
 */
export function stateOfView(view, views) {
  return keptState({ ...views[0]?.state, ...view.state });
}

/**
 * Whether a table shows a view as it was saved. A key that no view has, such
 * as a new filter, is no difference.
 * @template {Record<string, any>} State
 * @param {State} state
 * @param {Partial<State>} saved
 */
export function isAsSaved(state, saved) {
  return Object.keys(saved).every((key) => deepEqual(state[key], saved[key]));
}
