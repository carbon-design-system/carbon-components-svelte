// @ts-check
import { resolveLayoutDirection } from "../../utils/inline-direction.js";
import { rovingFocus } from "../../utils/roving-focus.js";

/**
 * Arrow keys across the marks of a graphic that can be picked, with one tab
 * stop. A graphic that isn't `enabled` adds no listeners.
 * @param {HTMLElement} node
 * @param {import("./roving-buttons.d.ts").RovingButtonsOptions} options
 */
export function rovingButtons(node, options) {
  /** @type {ReturnType<typeof rovingFocus> | undefined} */
  let roving;

  /** @param {import("./roving-buttons.d.ts").RovingButtonsOptions} next */
  function update({ enabled, onMove, ...rest }) {
    roving?.destroy();
    roving = enabled
      ? rovingFocus(node, {
          ...rest,
          focusOnMove: true,
          rtl: () => resolveLayoutDirection(undefined, node) === "rtl",
          onMove: (index, event) => {
            event.preventDefault();
            onMove(index);
          },
        })
      : undefined;
  }

  update(options);
  return { update, destroy: () => roving?.destroy() };
}
