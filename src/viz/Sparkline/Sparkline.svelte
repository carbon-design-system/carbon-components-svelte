<script>
  /** @restProps {svg} */

  /**
   * Values to plot. A missing or non-finite entry (`null`, `NaN`) is a gap:
   * it keeps its slot, so the rest of the series stays aligned.
   * @type {ReadonlyArray<number | null | undefined>}
   */
  export let values = [];

  /**
   * Visual representation of the series.
   * @type {"line" | "bar"}
   */
  export let kind = "line";

  /**
   * Stroke or fill color of the series.
   * Use a semantic name, a categorical index from 1 to 14, a viz token name
   * such as `"cat-03"`, or any CSS color.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /** Width of the viewBox, in pixels. */
  export let width = 96;

  /** Height of the viewBox, in pixels. */
  export let height = 24;

  /** Stroke width of the line. Only applies when `kind` is `"line"`. */
  export let strokeWidth = 2;

  /** Set to `true` to shade the area under the line. Only applies when `kind` is `"line"`. */
  export let fill = false;

  /**
   * Override the domain floor instead of deriving it from `values`.
   * @type {undefined | number}
   */
  export let min = undefined;

  /**
   * Override the domain ceiling instead of deriving it from `values`.
   * @type {undefined | number}
   */
  export let max = undefined;

  /** Set to `true` to mark the last value with a dot. Only applies when `kind` is `"line"`. */
  export let endPoint = false;

  /** Space between bars, in pixels. Only applies when `kind` is `"bar"`. */
  export let barGap = 2;

  /**
   * Index of the first projected value. The line is dashed from there on.
   * Only applies when `kind` is `"line"`.
   * @type {undefined | number}
   */
  export let forecastFrom = undefined;

  /**
   * Accessible name for the chart, rendered as `aria-label`. Describe the
   * series ("Requests per minute, last 24 hours") whenever the chart conveys
   * information not stated elsewhere. Leave empty to mark the chart as
   * decorative (`aria-hidden`).
   */
  export let label = "";

  /**
   * Obtain a reference to the SVG element.
   * @bindable readonly
   * @type {null | SVGSVGElement}
   */
  export let ref = null;

  import { pathArea } from "../utils/path-area.js";
  import { pathLine } from "../utils/path-line.js";
  import {
    getSparklineBars,
    getSparklinePoints,
    normalizeSparklineValues,
  } from "../utils/sparkline.js";
  import { vizColor } from "../utils/tokens.js";

  const END_POINT_SIZE = 5;

  $: normalizedValues = normalizeSparklineValues(values);
  $: linePadding = Math.max(strokeWidth, endPoint ? END_POINT_SIZE : 0) / 2;
  $: points =
    kind === "line"
      ? getSparklinePoints(normalizedValues, {
          width,
          height,
          padding: linePadding,
          min,
          max,
        })
      : [];
  $: lastPoint = endPoint ? [...points].reverse().find(Boolean) : undefined;
  // The projected tail shares its first point with the solid line, so the
  // two meet.
  $: cut =
    kind === "line" &&
    forecastFrom !== undefined &&
    forecastFrom > 0 &&
    forecastFrom < points.length - 1
      ? forecastFrom
      : undefined;
  $: linePath =
    kind === "line"
      ? pathLine(cut === undefined ? points : points.slice(0, cut + 1))
      : "";
  $: forecastPath = cut === undefined ? "" : pathLine(points.slice(cut));
  $: areaPath =
    kind === "line" && fill ? pathArea(points, height - linePadding) : "";
  $: bars =
    kind === "bar"
      ? getSparklineBars(normalizedValues, {
          width,
          height,
          gap: barGap,
          min,
          max,
        })
      : [];
</script>

<svg
  bind:this={ref}
  class:bx--sparkline={true}
  class:bx--sparkline--line={kind === "line"}
  class:bx--sparkline--bar={kind === "bar"}
  class:bx--sparkline--fill={kind === "line" && fill}
  style:--bx-viz-color={vizColor(color)}
  viewBox="0 0 {width} {height}"
  {width}
  {height}
  preserveAspectRatio="none"
  role={label ? "img" : undefined}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : "true"}
  focusable="false"
  {...$$restProps}
>
  {#if kind === "line"}
    {#if fill && areaPath}
      <path class:bx--sparkline__area={true} d={areaPath} />
    {/if}
    {#if linePath}
      <path
        class:bx--sparkline__line={true}
        d={linePath}
        stroke-width={strokeWidth}
        vector-effect="non-scaling-stroke"
      />
    {/if}
    {#if forecastPath}
      <path
        class:bx--sparkline__line={true}
        class:bx--sparkline__line--forecast={true}
        d={forecastPath}
        stroke-width={strokeWidth}
        vector-effect="non-scaling-stroke"
      />
    {/if}
    {#if lastPoint}
      <!-- A round line cap, which stays round when CSS stretches the svg. -->
      <path
        class:bx--sparkline__line={true}
        class:bx--sparkline__end={true}
        d={pathLine([lastPoint])}
        stroke-width={END_POINT_SIZE}
        vector-effect="non-scaling-stroke"
      />
    {/if}
  {:else}
    <!-- eslint-disable-next-line svelte/no-index-key -- a bar is its slot in the series -->
    {#each bars as bar, i (i)}
      {#if bar}
        <rect
          class:bx--sparkline__bar={true}
          x={bar.x}
          y={bar.y}
          width={bar.width}
          height={bar.height}
        />
      {/if}
    {/each}
  {/if}
</svg>
