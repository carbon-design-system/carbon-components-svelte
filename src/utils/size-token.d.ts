/**
 * The pixels of a `--cds-size-*` token where `element` stands, else
 * `fallback`.
 */
export function resolveSizeToken(
  element: Element | null | undefined,
  size: "xsmall" | "small" | "medium" | "large" | "xlarge",
  fallback: number,
): number;
