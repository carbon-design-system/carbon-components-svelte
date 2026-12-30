<script>
  /** @restProps {g} */

  /**
   * Specify the categories drawn as subtotals: their bar rises from zero
   * to the running total, and their own value is ignored. The first bar of
   * the chart, when it is one, starts at its own value.
   * @type {ReadonlyArray<string>}
   */
  export let totals = [];

  /** Specify the gap between slots, as a fraction of the slot */
  export let padding = 0.3;

  /** Specify the widest a bar may grow, in pixels */
  export let maxBarWidth = 64;

  /** Set to `false` to hide the connectors between bars */
  export let connectors = true;

  /**
   * Specify whether each bar has its value: above an increase and a total,
   * below a decrease, with a sign on a change. `"auto"` leaves out a value
   * with no room for it.
   * @type {"none" | "auto"}
   */
  export let labels = "auto";

  /**
   * Specify which direction is good. `"down"` suits cost and emissions.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Set to `false` to start the axis near the changes, in a `Chart` with
   * `zero={false}`. A gap then cuts the totals.
   */
  export let zero = true;

  import { getContext, onMount } from "svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { labelWidth, placeLabels } from "./label-layout.js";
  import {
    buildWaterfall,
    stepColors,
    withRoom,
    writeStep,
  } from "./waterfall-geometry.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    hover,
    useBand,
    includeY,
    clip,
    selectedKeys,
    highlight,
  } = getContext(CHART_CONTEXT);

  const LINE = 14;
  const GAP = 3;

  // Bars need one slot per x, asked for up front so the server render has it.
  const releaseBand = useBand();

  /** @type {Array<() => void>} */
  let releases = [];
  /** @type {[number, number] | null} */
  let registered = null;

  // The running total climbs past any one value, so the domain has to know.
  // Registering changes the domain, which runs this again: only write when
  // the extent itself moved, or it never settles.
  /** @param {[number, number] | null} next */
  function include(next) {
    if (
      next === registered ||
      (next &&
        registered &&
        next[0] === registered[0] &&
        next[1] === registered[1])
    ) {
      return;
    }
    for (const release of releases) release();
    releases = next ? [includeY(next[0]), includeY(next[1])] : [];
    registered = next;
  }

  // Depends on groups and scales only, so hover never rebuilds a bar.
  $: waterfall = buildWaterfall($groups, $scales, {
    totals,
    padding,
    maxBarWidth,
    zero,
  });
  $: include(withRoom(waterfall.extent, labels, zero));
  $: boxes = labels === "none" ? [] : layoutValues(waterfall.bars, $scales);
  $: colors = stepColors(waterfall.bars, $scales.categories, {
    positive,
    highlight: $highlight,
  });
  $: band =
    $hover && $scales.step
      ? { at: $scales.x.map($hover.x) - $scales.step / 2, size: $scales.step }
      : null;

  /**
   * @param {ReadonlyArray<import("./waterfall-geometry.js").WaterfallBar>} bars
   * @param {typeof $scales} current
   */
  function layoutValues(bars, current) {
    const { horizontal, plot, step } = current;
    const wanted = bars.map((bar) => {
      const total = bar.kind === "total";
      const text = writeStep(bar.value, current.yFormat, { signed: !total });
      const width = labelWidth(text);
      const fall = bar.end === "left" || bar.end === "bottom";
      if (horizontal) {
        const right = bar.x + bar.width + GAP;
        const left = bar.x - GAP - width;
        const x = fall ? left : right;
        return {
          key: bar.key,
          text,
          x: x < plot.x0 ? right : x + width > plot.x1 ? left : x,
          y: bar.y + bar.height / 2 - LINE / 2,
          width,
          height: LINE,
          total,
        };
      }
      const above = bar.y - GAP - LINE;
      const below = bar.y + bar.height + GAP;
      const y = fall ? below : above;
      return {
        key: bar.key,
        text,
        x: bar.x + bar.width / 2 - width / 2,
        y: y < 0 ? below : y + LINE > plot.y1 ? above : y,
        width,
        height: LINE,
        total,
      };
    });
    const room = horizontal
      ? wanted
      : wanted.filter((box) => box.width <= (step ?? 0));
    const kept = new Set(placeLabels(room, { gap: 1 }).map((box) => box.key));
    return room.filter((box) => kept.has(box.key));
  }

  /**
   * A slanted gap over a total that starts below the axis.
   * @param {import("./waterfall-geometry.js").WaterfallBar} bar
   * @param {number} at
   * @param {boolean} horizontal
   */
  function cutPath(bar, at, horizontal) {
    return horizontal
      ? `M${at - 5},${bar.y - 1}h4l6,${bar.height + 2}h-4z`
      : `M${bar.x - 1},${at + 1}v4l${bar.width + 2},-6v-4z`;
  }

  onMount(() => () => {
    releaseBand();
    for (const release of releases) release();
  });
</script>

<g clip-path={$clip} class:bx--viz-waterfall={true} {...$$restProps}>
  {#if band}
    <rect
      class:bx--viz-bars__band={true}
      x={$scales.horizontal ? $scales.plot.x0 : band.at}
      y={$scales.horizontal ? band.at : $scales.plot.y0}
      width={$scales.horizontal ? $scales.plot.x1 - $scales.plot.x0 : band.size}
      height={$scales.horizontal
        ? band.size
        : $scales.plot.y1 - $scales.plot.y0}
      aria-hidden="true"
    />
  {/if}
  {#if connectors}
    {#each waterfall.connectors as line (line.key)}
      <line
        class:bx--viz-waterfall__connector={true}
        x1={line.x1}
        y1={line.y1}
        x2={line.x2}
        y2={line.y2}
      />
    {/each}
  {/if}
  {#each waterfall.bars as bar (bar.key)}
    <rect
      class:bx--viz-bars__bar={true}
      class:bx--viz-bars__bar--dimmed={$hover !== null && $hover.x !== bar.slot}
      class:bx--viz-bars__bar--selected={$selectedKeys.has(bar.key)}
      class:bx--viz-bars__bar--top={bar.end === "top"}
      class:bx--viz-bars__bar--right={bar.end === "right"}
      class:bx--viz-bars__bar--bottom={bar.end === "bottom"}
      class:bx--viz-bars__bar--left={bar.end === "left"}
      x={bar.x}
      y={bar.y}
      width={bar.width}
      height={bar.height}
      style:--bx-viz-color={colors.get(bar.key)}
    />
    {#if bar.cut !== null}
      <path
        class:bx--viz-waterfall__cut={true}
        d={cutPath(bar, bar.cut, $scales.horizontal)}
      />
    {/if}
  {/each}
  {#each boxes as box (box.key)}
    <text
      class:bx--viz-labels__label={true}
      class:bx--viz-labels__label--strong={box.total}
      x={box.x + box.width / 2}
      y={box.y + box.height - 3}
      text-anchor="middle"
    >
      {box.text}
    </text>
  {/each}
</g>
