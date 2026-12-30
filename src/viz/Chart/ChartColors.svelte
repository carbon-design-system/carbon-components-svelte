<script>
  /**
   * Specify every name on the page, in order. Each gets a color, and keeps it
   * in every chart inside: the name of a series, a slice or a part.
   * @type {ReadonlyArray<string>}
   */
  export let names = [];

  /**
   * Specify the color of single names, over the ones from `names`. The
   * `colors` of a chart win over both.
   * @type {Record<string, import("../utils/tokens.js").VizColor>}
   */
  export let colors = {};

  /**
   * Specify the colors for `names`. `"distinct"` keeps them apart for
   * color-blind people. A number picks one of Carbon's prescribed groups for
   * up to five, starting at 1, to match Carbon Charts.
   * @type {import("../utils/tokens.js").VizPalette}
   */
  export let palette = "distinct";

  import { setContext } from "svelte";
  import { writable } from "svelte/store";
  import { categoricalColors } from "../utils/tokens.js";
  import { CHART_COLORS_CONTEXT } from "./context.js";

  const pinned = writable(
    /** @type {Record<string, import("../utils/tokens.js").VizColor>} */ ({}),
  );
  setContext(CHART_COLORS_CONTEXT, pinned);

  $: assigned = categoricalColors(names.length, palette);
  $: pinned.set({
    ...Object.fromEntries(names.map((name, i) => [name, assigned[i]])),
    ...colors,
  });
</script>

<slot />
