<script>
  /** @restProps {div} */

  /** Specify the number of items, one square each */
  export let value = 0;

  /**
   * Specify how many items are usual. Squares beyond it are highlighted, and
   * with fewer items the remaining places are left empty.
   * @type {number | null | undefined}
   */
  export let usual = undefined;

  /**
   * Specify how many of the items are drawn as outlines, for what was undone
   * or isn't done yet. They come last. Set to `true` for all of them.
   * @type {number | boolean}
   */
  export let hollow = false;

  /**
   * Specify the most squares in a row. There are fewer where they don't fit.
   * By default, the squares fill the width.
   * @type {number | undefined}
   */
  export let columns = undefined;

  /** Set to `true` to leave a gap after every ten squares and ten rows */
  export let grouped = false;

  /**
   * Specify the size of the squares.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify the accessible name. The numbers are appended to it. Leave empty
   * to mark the chart as decorative.
   */
  export let label = "";

  /**
   * Specify how numbers are written in the accessible name:
   * `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Override the words used in the accessible name.
   * @type {{ usual?: string; hollow?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { onMount } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { observeResize } from "../utils/resize-pool.js";
  import {
    fitColumns,
    getRowWidth,
    getUnitChartGeometry,
    toCount,
  } from "../utils/unit-chart.js";

  const localeContext = getLocaleContext();

  // The row before the width is known, such as in the server's HTML.
  const DEFAULT_COLUMNS = 20;

  /** @type {number | null} */
  let available = null;

  onMount(() => {
    if (!ref) return;
    available = ref.clientWidth || null;
    return observeResize(ref, (width) => {
      available = width || null;
    });
  });

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: count = toCount(value);
  $: most = toCount(columns);
  $: fitting =
    available === null
      ? most || DEFAULT_COLUMNS
      : fitColumns(available, size, grouped);
  $: geometry = getUnitChartGeometry({
    value,
    usual,
    hollow,
    columns: most ? Math.min(most, fitting) : fitting,
    size,
    grouped,
  });
  $: formatValue = resolveFormat(format ?? {}, effectiveLocale);
  $: words = { usual: "usually", hollow: "not done", ...translations };
  $: hollowCount = hollow === true ? count : Math.min(toCount(hollow), count);
  $: numbers = [
    formatValue(count),
    typeof usual === "number"
      ? `${words.usual} ${formatValue(toCount(usual))}`
      : "",
    hollowCount > 0 ? `${formatValue(hollowCount)} ${words.hollow}` : "",
  ]
    .filter(Boolean)
    .join(", ");
</script>

<div
  bind:this={ref}
  class:bx--viz-units={true}
  role={label ? "img" : undefined}
  aria-label={label ? `${label}: ${numbers}` : undefined}
  aria-hidden={label ? undefined : "true"}
  style:--bx-viz-inline-size={most
    ? `${getRowWidth(most, size, grouped)}px`
    : undefined}
  style:--bx-viz-min-inline-size="{getRowWidth(
    Math.min(10, most || 10),
    size,
    grouped,
  )}px"
  {...$$restProps}
>
  <svg
    class:bx--viz-units__svg={true}
    width={geometry.width}
    height={geometry.height}
    aria-hidden="true"
  >
    {#each geometry.paths as path (`${path.kind}-${path.hollow}`)}
      <path
        class:bx--viz-units__path={true}
        class:bx--viz-units__path--beyond={path.kind === "beyond"}
        class:bx--viz-units__path--missing={path.kind === "missing"}
        d={path.d}
      />
    {/each}
  </svg>
</div>
