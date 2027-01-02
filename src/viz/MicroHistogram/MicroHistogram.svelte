<script>
  /** @restProps {span} */

  /**
   * Specify the raw values to count into bins.
   * Ignored when `bins` is a list of bins.
   * @type {ReadonlyArray<number | null | undefined>}
   */
  export let values = [];

  /**
   * Specify a target bin count, a rule that derives one, or bins counted
   * elsewhere.
   * @type {number | "sturges" | "freedman-diaconis" | ReadonlyArray<import("../utils/bin.js").Bin>}
   */
  export let bins = "sturges";

  /**
   * Specify the range to bin over. Defaults to the extent of the values.
   * @type {readonly [number, number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify a value to mark, such as the current reading, or a range, such as
   * that of a filter. `null` is an open end, so `[500, null]` is from 500 on.
   * Drawn as a tick, or one at each end, and the bins it holds are emphasized.
   * @type {number | readonly [low: number | null, high: number | null] | null | undefined}
   */
  export let marker = undefined;

  /**
   * Specify the accessible name. The range and the marker are appended to it.
   * Leave empty to mark the graphic as decorative.
   */
  export let label = "";

  /**
   * Specify how values are written in the accessible name:
   * `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the color.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Override the words used in the accessible name.
   * @type {{ range?: string; marker?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import { bin } from "../utils/bin.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { getHistogramGeometry, markedRange } from "../utils/histogram.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: counted =
    typeof bins === "number" || typeof bins === "string"
      ? bin(values, { bins, domain })
      : bins;
  $: geometry = getHistogramGeometry(counted, marker);
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: words = { range: "range", marker: "marker", ...translations };
  $: name = [
    label,
    [
      geometry.bars.length > 0
        ? `${words.range} ${formatValue(geometry.domain[0])}–${formatValue(geometry.domain[1])}`
        : "",
      geometry.markers.length === 0
        ? ""
        : `${words.marker} ${writeMarker(marker, formatValue)}`,
    ]
      .filter(Boolean)
      .join(", "),
  ]
    .filter(Boolean)
    .join(": ");

  /**
   * @param {typeof marker} mark
   * @param {(value: number) => string} write
   */
  function writeMarker(mark, write) {
    const range = markedRange(mark);
    if (range === null) return write(Number(mark));
    const [low, high] = range;
    if (low === null) return `≤ ${write(Number(high))}`;
    if (high === null) return `≥ ${write(low)}`;
    return low === high ? write(low) : `${write(low)}–${write(high)}`;
  }
</script>

<span
  bind:this={ref}
  class:bx--viz-micro-histogram={true}
  class:bx--viz-micro-histogram--sm={size === "sm"}
  class:bx--viz-micro-histogram--lg={size === "lg"}
  class:bx--viz-micro-histogram--marked={geometry.markers.length > 0}
  role={label ? "img" : undefined}
  aria-label={label ? name : undefined}
  aria-hidden={label ? undefined : "true"}
  style:--bx-viz-color={vizColor(color)}
  {...$$restProps}
>
  <span class:bx--viz-micro-histogram__bars={true}>
    {#each geometry.bars as bar (bar.index)}
      <span
        class:bx--viz-micro-histogram__bar={true}
        class:bx--viz-micro-histogram__bar--marked={bar.marked}
        class:bx--viz-micro-histogram__bar--empty={bar.pct === 0}
        style:--bx-viz-pct={bar.pct}
      ></span>
    {/each}
  </span>
  <!-- Both ends can be at the same place. -->
  <!-- eslint-disable-next-line svelte/no-index-key -->
  {#each geometry.markers as pct, i (i)}
    <span class:bx--viz-micro-histogram__marker={true} style:--bx-viz-pct={pct}
    ></span>
  {/each}
</span>
