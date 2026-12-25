import type { FormatDeltaOptions } from "../../utils/format-delta.js";

/** `formatDelta` with a minus sign (U+2212) on a loss, not a hyphen. */
export function formatChange(
  value: number | null | undefined,
  options?: FormatDeltaOptions,
): string | undefined;
