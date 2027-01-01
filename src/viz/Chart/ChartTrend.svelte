<script>
  /** @restProps {g} */

  /**
   * Specify the series to fit. Defaults to one line through the points of
   * every visible series.
   * @type {string | number | undefined}
   */
  export let series = undefined;

  /**
   * Specify how much of the spread, from 0 to 1, the line has to explain to
   * be drawn.
   */
  export let minFit = 0;

  /**
   * Specify a text about the line, written in the corner that it leaves
   * free. A function gets the fit.
   * @type {string | ((fit: import("../utils/trend.js").TrendFit) => string)}
   */
  export let label = "";

  import { getContext, onMount } from "svelte";
  import { fitLine } from "../utils/trend.js";
  import { CHART_CONTEXT } from "./context.js";
  import { labelWidth } from "./label-layout.js";
  import { pickGroups, yScaleOf } from "./model.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, clip, plotClip, keepClear } =
    getContext(CHART_CONTEXT);

  /** On a log axis the line is a curve. */
  const STEPS = 32;
  const key = {};
  onMount(() => () => keepClear(key, []));

  $: mine = pickGroups(
    $groups,
    series === undefined ? undefined : [series],
  ).filter((group) => !group.hidden);
  $: fit = fitLine(
    mine.flatMap((group) => [...group.xs]),
    mine.flatMap((group) => [...group.ys]),
  );
  $: shown = fit && fit.r2 >= minFit ? fit : null;
  $: d = shown && mine.length > 0 ? pathOf(shown, $scales, mine[0]) : "";
  $: text = shown ? (typeof label === "function" ? label(shown) : label) : "";
  $: place = placeText(text, $scales, shown?.slope ?? 0);
  $: keepClear(key, text ? [place.box] : []);

  /**
   * @param {import("../utils/trend.js").TrendFit} line
   * @param {typeof $scales} current
   * @param {(typeof mine)[number]} group
   */
  function pathOf({ slope, intercept, from, to }, current, group) {
    const y = yScaleOf(current, group);
    const isLog = current.xScale === "log";
    return Array.from({ length: STEPS + 1 }, (_, i) => {
      const at = isLog
        ? from * (to / from) ** (i / STEPS)
        : from + ((to - from) * i) / STEPS;
      return [current.x.map(at), y.map(intercept + slope * at)];
    })
      .filter((point) => point.every(Number.isFinite))
      .map(([along, across]) =>
        current.horizontal ? `${across},${along}` : `${along},${across}`,
      )
      .map((point, i) => `${i === 0 ? "M" : "L"}${point}`)
      .join("");
  }

  /**
   * At the right end, below a line that rises and above one that falls.
   * @param {string} words
   * @param {typeof $scales} current
   * @param {number} slope
   */
  function placeText(words, { plot, horizontal }, slope) {
    const x = plot.x1 - 8;
    // Down the drawing, a horizontal chart's x grows and its line falls.
    const y = slope >= 0 === horizontal ? plot.y0 + 16 : plot.y1 - 8;
    const width = labelWidth(words, 7);
    return { x, y, box: { x: x - width, y: y - 12, width, height: 14 } };
  }
</script>

<!-- The curve of a line on a log axis bends out of the plot. -->
<g
  clip-path={$scales.xScale === "log" ? plotClip : $clip}
  aria-hidden="true"
  {...$$restProps}
>
  {#if d}
    <path class:bx--viz-trend__line={true} {d} />
    {#if text}
      <text
        class:bx--viz-labels__label={true}
        class:bx--viz-labels__label--strong={true}
        x={place.x}
        y={place.y}
        text-anchor="end"
      >
        {text}
      </text>
    {/if}
  {/if}
</g>
