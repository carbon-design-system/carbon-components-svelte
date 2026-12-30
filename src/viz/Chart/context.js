// @ts-check
// Context shared by `Chart` and the marks composed inside it.

/** @typedef {import("./context.d.ts").ChartContext<any>} ChartContext */

export const CHART_CONTEXT = "carbon:viz:Chart";

/** Context a facet grid gives the charts inside it. */
export const FACETS_CONTEXT = "carbon:viz:SmallMultiples";

/**
 * Context a preset gives its `Chart`: what its marks register once they mount,
 * which the server has to know before it writes the axes and the summary.
 */
export const CHART_SEED_CONTEXT = "carbon:viz:Chart:seed";

/** Context `ChartColors` gives every chart inside it: a store of series colors. */
export const CHART_COLORS_CONTEXT = "carbon:viz:ChartColors";
