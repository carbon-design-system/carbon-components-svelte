<script>
  /** @restProps {g} */

  /** Specify the radius of a cell, in pixels */
  export let radius = 12;

  /**
   * Specify the hue of the cells, pale for few points and dark for many.
   * @type {import("../utils/tokens.js").VizSequentialHue}
   */
  export let hue = "blue";

  /**
   * Specify the series to count. Defaults to every visible series.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  /** Set to `false` to hide the key, with the fewest and the most points of a cell */
  export let legend = true;

  import { getContext, onMount } from "svelte";
  import { sequentialColor } from "../utils/color-scale.js";
  import { hexagonPath, hexbin } from "../utils/hexbin.js";
  import { CHART_CONTEXT } from "./context.js";
  import { labelWidth } from "./label-layout.js";
  import { pickGroups } from "./model.js";
  import { plotPoints } from "./plot-points.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, hover, usePointHover, plotClip } =
    getContext(CHART_CONTEXT);

  /** The size of a step of the key, and how many it has. */
  const STEP = 12;
  const STEPS = 5;
  const INSET = 8;
  const GAP = 6;

  // Many points share nearly the same x, so hover follows the nearest one.
  const releaseHover = usePointHover();
  onMount(() => releaseHover);

  $: points = plotPoints(pickGroups($groups, series), $scales);
  // Depends on the points and the radius only, so hover never counts again.
  $: cells = hexbin(points, radius);
  $: counts = cells.map((cell) => cell.count);
  $: most = Math.max(0, ...counts);
  $: least = Math.min(most, ...counts);
  // The root of the count, so few points still show beside many.
  $: colorOf = (/** @type {number} */ count) =>
    sequentialColor(Math.sqrt(count / most), hue, { minStep: 2 });
  $: key = placeKey(cells, $scales.plot, radius, least, most);
  $: shape = hexagonPath(Math.max(radius - 0.5, 1));
  $: cellOf = new Map(
    cells.flatMap((cell) =>
      cell.indices.map((i) => /** @type {const} */ ([points[i].key, cell.key])),
    ),
  );
  $: hovered = $hover?.points[0];
  $: active = hovered && cellOf.get(`${hovered.series}:${hovered.index}`);

  /**
   * The corner of the plot where the key covers the fewest cells.
   * @param {typeof cells} all
   * @param {typeof $scales.plot} plot
   * @param {number} reach
   * @param {number} low
   * @param {number} high
   */
  function placeKey(all, plot, reach, low, high) {
    const start = labelWidth(String(low)) + GAP;
    const end = start + STEP * STEPS + GAP;
    const width = end + labelWidth(String(high));
    const left = plot.x0 + INSET;
    const right = plot.x1 - INSET - width;
    const top = plot.y0 + INSET;
    const bottom = plot.y1 - INSET - STEP;
    const covered = (/** @type {{ x: number; y: number }} */ { x, y }) =>
      all.filter(
        (cell) =>
          cell.x > x - reach &&
          cell.x < x + width + reach &&
          cell.y > y - reach &&
          cell.y < y + STEP + reach,
      ).length;
    const corners = [
      { x: right, y: bottom },
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
    ];
    const best = corners.reduce((a, b) => (covered(b) < covered(a) ? b : a));
    // Evenly from the root of the fewest to that of the most.
    const steps = Array.from({ length: STEPS }, (_, i) => {
      const from = Math.sqrt(low);
      const root = from + ((Math.sqrt(high) - from) * i) / (STEPS - 1);
      return { x: start + i * STEP, count: root * root };
    });
    return { ...best, end, steps };
  }
</script>

<g {...$$restProps}>
  <!-- A cell reaches past its points, and so past the axes. -->
  <g clip-path={plotClip}>
    {#each cells as cell (cell.key)}
      <path
        class:bx--viz-hexbin__cell={true}
        class:bx--viz-hexbin__cell--active={cell.key === active}
        transform="translate({cell.x} {cell.y})"
        d={shape}
        style:--bx-viz-color={colorOf(cell.count)}
      />
    {/each}
  </g>
  {#if legend && most > least}
    <g aria-hidden="true" transform="translate({key.x} {key.y})">
      <text class:bx--viz-labels__label={true} y={STEP - 2}>{least}</text>
      {#each key.steps as step (step.x)}
        <rect
          class:bx--viz-hexbin__key={true}
          x={step.x}
          width={STEP}
          height={STEP}
          style:--bx-viz-color={colorOf(step.count)}
        />
      {/each}
      <text class:bx--viz-labels__label={true} x={key.end} y={STEP - 2}>
        {most}
      </text>
    </g>
  {/if}
</g>
