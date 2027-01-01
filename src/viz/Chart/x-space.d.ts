/** Where a value stands along the x axis, in even steps. */
export function toSpace(log: boolean, value: number): number;

/** Back to a value: one of `known` when the place came from it. */
export function fromSpace(
  log: boolean,
  at: number,
  known?: ReadonlyArray<number>,
): number;

/** The places of ascending `xs`. Computed once per array. */
export function spacesOf(
  log: boolean,
  xs: ReadonlyArray<number>,
): ReadonlyArray<number>;
