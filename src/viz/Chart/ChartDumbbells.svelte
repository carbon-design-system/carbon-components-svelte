<script>
  /** @restProps {g} */

  /**
   * Specify the series the bar starts at, drawn as a ring. Defaults to the
   * first series.
   * @type {string | number | undefined}
   */
  export let from = undefined;

  /**
   * Specify the series the bar ends at, drawn as a dot. Defaults to the
   * second series.
   * @type {string | number | undefined}
   */
  export let to = undefined;

  /** Specify the radius of the dots, in pixels */
  export let radius = 5;

  import { getContext, onMount } from "svelte";
  import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
  import { CHART_CONTEXT } from "./context.js";
  import { buildDumbbells, pairOf } from "./dumbbell-geometry.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    hover,
    useBand,
    clip,
    highlight,
    selectedKeys,
    emphasis,
    setShapes,
  } = getContext(CHART_CONTEXT);

  const RING = 2;
  /** How far the ring reaches past a dot that would cover it. */
  const REACH = 3;

  // A dumbbell sits in a slot like a bar, asked for up front so the server
  // render has it.
  const releaseBand = useBand();
  onMount(() => releaseBand);

  // Depends on groups and scales only, so hover never rebuilds a pair.
  $: pairs = buildDumbbells($groups, $scales, { from, to });
  $: ends = pairOf($groups, { from, to });
  // The ends differ without color, in the legend too.
  $: setShapes(
    new Map(
      ends
        ? [
            [ends[0].key, /** @type {const} */ ("ring")],
            [ends[1].key, /** @type {const} */ ("circle")],
          ]
        : [],
    ),
    "symbol",
  );
  $: flipped = $scales.horizontal;
  $: context = contextColors($scales.categories, $highlight);
  // A highlighted pair keeps its two colors, which tell its ends apart.
  $: dots = pairs.map((pair) => {
    const gray =
      context[$scales.categories[pair.slot]] === CONTEXT_COLOR
        ? CONTEXT_COLOR
        : undefined;
    return {
      ...pair,
      ring:
        Math.abs(pair.end - pair.start) < radius * 2 ? radius + REACH : radius,
      fromColor: gray ?? pair.fromColor,
      toColor: gray ?? pair.toColor,
    };
  });
  $: band =
    $hover && $scales.step
      ? { at: $scales.x.map($hover.x) - $scales.step / 2, size: $scales.step }
      : null;
</script>

<g clip-path={$clip} class:bx--viz-dumbbells={true} {...$$restProps}>
  {#if band}
    <rect
      class:bx--viz-bars__band={true}
      x={flipped ? $scales.plot.x0 : band.at}
      y={flipped ? band.at : $scales.plot.y0}
      width={flipped ? $scales.plot.x1 - $scales.plot.x0 : band.size}
      height={flipped ? band.size : $scales.plot.y1 - $scales.plot.y0}
      aria-hidden="true"
    />
  {/if}
  {#each dots as pair (pair.slot)}
    <g
      class:bx--viz-dumbbells__pair={true}
      class:bx--viz-dumbbells__pair--dimmed={$hover !== null &&
        $hover.x !== pair.slot}
    >
      <line
        class:bx--viz-dumbbells__bar={true}
        x1={flipped ? pair.start : pair.along}
        y1={flipped ? pair.along : pair.start}
        x2={flipped ? pair.end : pair.along}
        y2={flipped ? pair.along : pair.end}
      />
      <circle
        class:bx--viz-dumbbells__ring={true}
        class:bx--viz-dumbbells__ring--dimmed={ends !== null &&
          $emphasis === ends[1].key}
        class:bx--viz-dumbbells__ring--selected={$selectedKeys.has(
          pair.fromKey,
        )}
        cx={flipped ? pair.start : pair.along}
        cy={flipped ? pair.along : pair.start}
        r={pair.ring - RING / 2}
        stroke-width={RING}
        style:--bx-viz-color={pair.fromColor}
      />
      <circle
        class:bx--viz-dumbbells__dot={true}
        class:bx--viz-dumbbells__dot--dimmed={ends !== null &&
          $emphasis === ends[0].key}
        class:bx--viz-dumbbells__dot--selected={$selectedKeys.has(pair.toKey)}
        cx={flipped ? pair.end : pair.along}
        cy={flipped ? pair.along : pair.end}
        r={radius}
        style:--bx-viz-color={pair.toColor}
      />
    </g>
  {/each}
</g>
