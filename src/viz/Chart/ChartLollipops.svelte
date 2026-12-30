<script>
  /** @restProps {g} */

  /** Specify the radius of the head, in pixels */
  export let radius = 5;

  /** Specify the gap between slots, as a fraction of the slot */
  export let padding = 0.2;

  /**
   * Specify the series to draw. Defaults to every series, so set it when
   * marks share a chart, as bars and a line do in a combo.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let series = undefined;

  import { getContext, onMount } from "svelte";
  import { CONTEXT_COLOR, contextColors } from "../utils/page-colors.js";
  import { buildBars } from "./bar-geometry.js";
  import { CHART_CONTEXT } from "./context.js";
  import { pickGroups } from "./model.js";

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
  } = getContext(CHART_CONTEXT);

  // A lollipop sits in a slot like a bar, asked for up front so the server
  // render has it.
  const releaseBand = useBand();
  onMount(() => releaseBand);

  $: flipped = $scales.horizontal;
  $: mine = pickGroups($groups, series);
  // The bar geometry knows the lane, the zero, and which way it grows.
  // Depends on groups and scales only, so hover never rebuilds it.
  $: pops = buildBars(mine, $scales, { padding }).map((bar) => {
    const along = flipped ? bar.y + bar.height / 2 : bar.x + bar.width / 2;
    const ends = flipped
      ? [bar.x, bar.x + bar.width]
      : [bar.y + bar.height, bar.y];
    const [foot, tip] = bar.value < 0 ? ends.reverse() : ends;
    return { ...bar, along, foot, tip };
  });
  // With one series the names are of lollipops, as they are of bars.
  $: context =
    mine.length === 1 ? contextColors($scales.categories, $highlight) : {};
  $: band =
    $hover && $scales.step
      ? { at: $scales.x.map($hover.x) - $scales.step / 2, size: $scales.step }
      : null;
</script>

<g clip-path={$clip} class:bx--viz-lollipops={true} {...$$restProps}>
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
  {#each pops as pop (pop.key)}
    <g
      class:bx--viz-lollipops__pop={true}
      class:bx--viz-lollipops__pop--dimmed={($hover !== null &&
        $hover.x !== pop.slot) ||
        ($emphasis !== null && $emphasis !== pop.series)}
      class:bx--viz-lollipops__pop--selected={$selectedKeys.has(pop.key)}
      style:--bx-viz-color={context[$scales.categories[pop.slot]] ===
      CONTEXT_COLOR
        ? CONTEXT_COLOR
        : pop.color}
    >
      <line
        class:bx--viz-lollipops__stem={true}
        x1={flipped ? pop.foot : pop.along}
        y1={flipped ? pop.along : pop.foot}
        x2={flipped ? pop.tip : pop.along}
        y2={flipped ? pop.along : pop.tip}
      />
      <circle
        class:bx--viz-lollipops__head={true}
        cx={flipped ? pop.tip : pop.along}
        cy={flipped ? pop.along : pop.tip}
        r={radius}
      />
    </g>
  {/each}
</g>
