import type { NumberFormat } from "./format-compact.js";

/**
 * Writes the values of one scale. Without a `format` they all have the same
 * decimals.
 */
export function resolveEven(
  format: NumberFormat | undefined,
  values: ReadonlyArray<number | null>,
  locale?: string,
): (value: number) => string;
