<script>
  /** @restProps {g} */

  /**
   * Specify the x value to mark. Unlike `ChartThreshold`, a marker never
   * grows the domain: outside it, nothing is drawn.
   * @type {number | Date}
   */
  export let x;

  /** Specify the label, drawn at the top of the rule */
  export let label = "";

  import { getContext, onMount } from "svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { placeMarkerLabels } from "./label-layout.js";

  const ROW = 14;

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, size, markers, reserveMargin } = getContext(CHART_CONTEXT);

  /** @type {(() => void) | undefined} */
  let release;
  let reservedSide = "";
  let reservedPx = 0;
  /** This rule among the chart's markers. */
  const key = {};

  // The label sits outside the plot. Reserving rebuilds the scales, which
  // runs this again: only act on a change.
  /**
   * @param {boolean} needed
   * @param {boolean} horizontal
   * @param {number} rows
   */
  function reserve(needed, horizontal, rows) {
    const side = needed ? (horizontal ? "right" : "top") : "";
    const px = horizontal ? 32 : ROW * rows;
    if (side === reservedSide && px === reservedPx) return;
    release?.();
    release = side ? reserveMargin(side, px, "marker") : undefined;
    reservedSide = side;
    reservedPx = px;
  }

  /**
   * The chart's markers, with this one as it is now.
   * @param {ReadonlyArray<import("./context.js").ChartMarkerLabel>} list
   * @param {import("./context.js").ChartMarkerLabel | undefined} mine
   */
  function withMine(list, mine) {
    if (!mine) return list.filter((marker) => marker.key !== key);
    return list.some((marker) => marker.key === key)
      ? list.map((marker) => (marker.key === key ? mine : marker))
      : [...list, mine];
  }

  /** @param {import("./context.js").ChartMarkerLabel | undefined} mine */
  function publish(mine) {
    const before = $markers.find((marker) => marker.key === key);
    if (before?.at !== mine?.at || before?.text !== mine?.text) {
      $markers = withMine($markers, mine);
    }
  }

  $: reserve(Boolean(label), $scales.horizontal, Math.max(1, layout.rows));
  $: at = $scales.x.map(x);
  $: [from, to] = $scales.horizontal
    ? [$scales.plot.y0, $scales.plot.y1]
    : [$scales.plot.x0, $scales.plot.x1];
  $: inside = Number.isFinite(at) && at >= from - 0.5 && at <= to + 0.5;
  $: mine =
    inside && label && !$scales.horizontal
      ? { key, at, text: label }
      : undefined;
  $: layout = placeMarkerLabels(withMine($markers, mine), $size.width);
  $: publish(mine);
  $: place = layout.places.get(key);
  $: lift = place ? ROW * (layout.rows - 1 - place.row) : 0;

  // Clear of the rule before it, which runs up past this row.
  $: nudge = place?.row && place.anchor === "start" ? 3 : 0;

  onMount(() => () => {
    release?.();
    publish(undefined);
  });
</script>

{#if inside}
  <g class:bx--viz-marker={true} aria-hidden="true" {...$$restProps}>
    <line
      class:bx--viz-marker__line={true}
      x1={$scales.horizontal ? $scales.plot.x0 : at}
      x2={$scales.horizontal ? $scales.plot.x1 : at}
      y1={$scales.horizontal
        ? at
        : $scales.plot.y0 - (place?.connects ? lift : 0)}
      y2={$scales.horizontal ? at : $scales.plot.y1}
    />
    {#if label}
      <text
        class:bx--viz-marker__label={true}
        x={$scales.horizontal ? $scales.plot.x1 + 4 : at + nudge}
        y={$scales.horizontal ? at : $scales.plot.y0 - 6 - lift}
        dy={$scales.horizontal ? "0.32em" : undefined}
        text-anchor={$scales.horizontal ? "start" : (place?.anchor ?? "middle")}
      >
        {label}
      </text>
    {/if}
  </g>
{/if}
