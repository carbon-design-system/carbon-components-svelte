/**
 * `"small"` is a thin one where the state has no length, and `"none"` is the
 * hatch of what has no state.
 */
export type StateShape =
  "thin" | "small" | "half" | "striped" | "hollow" | "outline" | "none";

/**
 * The shape of a state, by the name of its color. `undefined` is a full
 * block: an error, or a color that names no state.
 */
export function stateShape(color: unknown): StateShape | undefined;
