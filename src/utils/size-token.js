// @ts-check
import { resolveCssLength } from "./css-length.js";

/**
 * The pixels of a `--cds-size-*` token where `element` stands, so that rows
 * placed by script are as tall as the rows CSS draws under a theme.
 *
 * @param {Element | null | undefined} element The document when not set.
 * @param {"xsmall" | "small" | "medium" | "large" | "xlarge"} size
 * @param {number} fallback Without a document or a stylesheet.
 * @returns {number}
 */
export function resolveSizeToken(element, size, fallback) {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(
    element ?? document.documentElement,
  ).getPropertyValue(`--cds-size-${size}`);
  return resolveCssLength(value) ?? fallback;
}
