<script>
  /** @restProps {span} */

  /**
   * Specify the values, one dot each. Missing values are left out.
   * @type {ReadonlyArray<number | null | undefined>}
   */
  export let values = [];

  /**
   * Specify the range the strip covers. Defaults to the extent of the values
   * and the marker. Share one domain across rows so the positions compare.
   * @type {readonly [number, number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify the scale. On `"log"`, equal distances are equal ratios, so
   * values of very different size share one strip.
   * @type {"linear" | "log"}
   */
  export let scale = "linear";

  /**
   * Specify the values to draw a grid line at.
   * @type {ReadonlyArray<number>}
   */
  export let ticks = [];

  /**
   * Specify a value to mark, such as a limit.
   * @type {number | null | undefined}
   */
  export let marker = undefined;

  /**
   * Specify the value above which a dot is drawn larger and solid.
   * @type {number | undefined}
   */
  export let highlightAbove = undefined;

  /**
   * Specify the accessible name. The count, the range, and the marker are
   * appended to it. Leave empty to mark the graphic as decorative.
   */
  export let label = "";

  /**
   * Specify how values are written in the accessible name:
   * `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the color of the dots.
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
   * @type {{ count?: string; range?: string; highlighted?: string; marker?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import { getDotStripGeometry } from "../utils/dot-strip.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: geometry = getDotStripGeometry({
    values,
    domain,
    scale,
    ticks,
    marker,
    highlightAbove,
  });
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: formatCount = resolveFormat({}, effectiveLocale);
  $: words = {
    count: "count",
    range: "range",
    highlighted: "highlighted",
    marker: "marker",
    ...translations,
  };
  $: highlighted = geometry.dots.filter((dot) => dot.highlighted).length;
  $: name = [
    label,
    [
      `${words.count} ${formatCount(geometry.dots.length)}`,
      geometry.extent
        ? `${words.range} ${formatValue(geometry.extent[0])}–${formatValue(geometry.extent[1])}`
        : "",
      highlighted > 0 ? `${words.highlighted} ${formatCount(highlighted)}` : "",
      geometry.markerPct === null
        ? ""
        : `${words.marker} ${formatValue(Number(marker))}`,
    ]
      .filter(Boolean)
      .join(", "),
  ]
    .filter(Boolean)
    .join(": ");
</script>

<span
  bind:this={ref}
  class:bx--viz-dot-strip={true}
  class:bx--viz-dot-strip--sm={size === "sm"}
  class:bx--viz-dot-strip--lg={size === "lg"}
  role={label ? "img" : undefined}
  aria-label={label ? name : undefined}
  aria-hidden={label ? undefined : "true"}
  style:--bx-viz-color={vizColor(color)}
  {...$$restProps}
>
  {#each geometry.ticks as tick (tick.value)}
    <span class:bx--viz-dot-strip__tick={true} style:--bx-viz-pct={tick.pct}
    ></span>
  {/each}
  {#each geometry.dots as dot (dot.id)}
    <span
      class:bx--viz-dot-strip__dot={true}
      class:bx--viz-dot-strip__dot--highlighted={dot.highlighted}
      class:bx--viz-dot-strip__dot--outside={dot.outside}
      style:--bx-viz-pct={dot.pct}
    ></span>
  {/each}
  {#if geometry.markerPct !== null}
    <span
      class:bx--viz-dot-strip__marker={true}
      style:--bx-viz-pct={geometry.markerPct}
    ></span>
  {/if}
</span>
