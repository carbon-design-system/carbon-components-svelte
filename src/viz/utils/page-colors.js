// @ts-check
import { getContext } from "svelte";
import { readable } from "svelte/store";
import { CHART_COLORS_CONTEXT } from "../Chart/context.js";
import { categoricalColors, vizColor } from "./tokens.js";

/** The gray of a series that is there for context, 3:1 on the background. */
export const CONTEXT_COLOR = "var(--cds-border-strong-01)";

/** What a chart with one color draws in: the text color in high contrast. */
export const SINGLE_COLOR = "var(--bx-viz-single, var(--cds-viz-interactive))";

/** Text on `SINGLE_COLOR`. */
export const ON_SINGLE_COLOR =
  "var(--bx-viz-on-single, var(--cds-viz-on-interactive))";

const NONE = readable(
  /** @type {Record<string, import("./tokens.d.ts").VizColor>} */ ({}),
);

/**
 * The colors a `ChartColors` around the page pins to names. Empty without one.
 * Call it while the component initializes.
 * @returns {import("svelte/store").Readable<Record<string, import("./tokens.d.ts").VizColor>>}
 */
export function getPageColors() {
  return getContext(CHART_COLORS_CONTEXT) ?? NONE;
}

/**
 * The color pinned to a name, or `fallback`.
 * @param {Record<string, import("./tokens.d.ts").VizColor>} pinned
 * @param {string | undefined} name
 * @param {string | undefined} fallback
 * @returns {string | undefined}
 */
export function pinnedColor(pinned, name, fallback) {
  return (name !== undefined && vizColor(pinned[name])) || fallback;
}

/**
 * Gray for every key but the highlighted ones, which take their pinned color
 * or the distinct ones in order: blue for one. Nothing without a
 * highlight, or when no key matches it, so a typo never grays the chart.
 * @param {Iterable<string | number>} keys
 * @param {ReadonlyArray<string | number> | undefined} highlight
 * @param {Record<string, import("./tokens.d.ts").VizColor>} [pinned]
 * @returns {Record<string, string>}
 */
export function contextColors(keys, highlight, pinned = {}) {
  const all = [...new Set([...keys].map(String))];
  const wanted = new Set((highlight ?? []).map(String));
  const marked = all.filter((key) => wanted.has(key));
  if (marked.length === 0) return {};
  const colors = categoricalColors(marked.length);
  return Object.fromEntries(
    all.map((key) => [
      key,
      wanted.has(key)
        ? /** @type {string} */ (
            pinnedColor(pinned, key, colors[marked.indexOf(key)])
          )
        : CONTEXT_COLOR,
    ]),
  );
}
