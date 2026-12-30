<script>
  /** @restProps {g} */

  /** Specify how many lines to draw, from a tenth of the peak up */
  export let levels = 6;

  /** Specify how far one point reaches, in pixels. Larger is smoother. */
  export let bandwidth = 20;

  /** Specify the size of the grid under the lines, in pixels. Smaller is finer, and slower. */
  export let cellSize = 4;

  /**
   * Specify the hue of the lines, pale for few points and dark for many.
   * @type {import("../utils/tokens.js").VizSequentialHue}
   */
  export let hue = "blue";

  /**
   * Specify the series to count. Defaults to every visible series.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  import { getContext } from "svelte";
  import { sequentialColor } from "../utils/color-scale.js";
  import { contours, densityGrid, levelsFor } from "../utils/contour.js";
  import { CHART_CONTEXT } from "./context.js";
  import { pickGroups } from "./model.js";
  import { plotPoints } from "./plot-points.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, clip } = getContext(CHART_CONTEXT);

  $: plot = $scales.plot;
  // Depends on the points and the options only, so hover never runs it again.
  $: grid = densityGrid(
    plotPoints(pickGroups($groups, series), $scales).map(({ x, y }) => ({
      x: x - plot.x0,
      y: y - plot.y0,
    })),
    {
      width: Math.max(plot.x1 - plot.x0, 1),
      height: Math.max(plot.y1 - plot.y0, 1),
      cellSize,
      bandwidth,
    },
  );
  $: lines = contours(
    grid,
    levelsFor(grid.peak, Math.max(1, Math.floor(levels))),
  );
</script>

<g clip-path={$clip} {...$$restProps}>
  <g transform="translate({plot.x0} {plot.y0})">
    {#each lines as line, i (line.level)}
      <path
        class:bx--viz-contours__line={true}
        d={line.d}
        style:--bx-viz-color={sequentialColor(
          lines.length > 1 ? i / (lines.length - 1) : 1,
          hue,
          { minStep: 4 },
        )}
      />
    {/each}
  </g>
</g>
