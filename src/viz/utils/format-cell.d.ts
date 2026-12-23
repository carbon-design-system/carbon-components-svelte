import type { NumberFormat } from "./format-compact.js";

/** The number of a table cell. One that rounds to zero reads `<1%`, not `0%`. */
export function formatCellNumber(
  value: number | null | undefined,
  format?: NumberFormat,
  locale?: string,
): string;

/** The change of a table cell, with its sign: `+2.6%`. */
export function formatCellChange(
  value: number | null | undefined,
  format?: NumberFormat,
  locale?: string,
): string;
