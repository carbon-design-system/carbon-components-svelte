export type StateShape = "thin" | "striped" | "hollow" | "outline";

/**
 * The shape of a state, by the name of its color. `undefined` is a full
 * block: an error, or a color that names no state.
 */
export function stateShape(color: unknown): StateShape | undefined;
