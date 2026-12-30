import type { Readable } from "svelte/store";
import type { VizColor } from "./tokens.js";

export const CONTEXT_COLOR: string;
export const SINGLE_COLOR: string;
export const ON_SINGLE_COLOR: string;

/** The colors pinned to names around the page. Empty without any. */
export function getPageColors(): Readable<Record<string, VizColor>>;

/** The color pinned to a name, or `fallback`. */
export function pinnedColor(
  pinned: Record<string, VizColor>,
  name: string | undefined,
  fallback: string | undefined,
): string | undefined;

/** Gray for every key but the highlighted ones. Empty when none matches. */
export function contextColors(
  keys: Iterable<string | number>,
  highlight: ReadonlyArray<string | number> | undefined,
  pinned?: Record<string, VizColor>,
): Record<string, string>;
