// @ts-check

/** @type {Record<string, import("./state-shape.d.ts").StateShape>} */
const SHAPES = {
  success: "thin",
  warning: "striped",
  info: "hollow",
  neutral: "outline",
};

/**
 * The shape of a state, by the name of its color. What is fine is small and
 * what needs a person is large, so a state reads in gray and for someone who
 * sees green and red as one color. `undefined` is a full block: an error, or
 * a color that names a kind and not a state.
 *
 * @param {unknown} color
 * @returns {import("./state-shape.d.ts").StateShape | undefined}
 */
export function stateShape(color) {
  return SHAPES[String(color)];
}
