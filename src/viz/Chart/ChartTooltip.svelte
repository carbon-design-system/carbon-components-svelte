<script>
  /**
   * @restProps {div}
   * @slot {{ x: number; xLabel: string; points: Array<import("./model.js").TooltipPoint>; hidden: number }}
   */

  /**
   * Specify how long a pointer must rest on the chart before the tooltip
   * shows, in milliseconds, so a pointer passing over never flashes it.
   * A key press shows it at once; once shown it follows without delay,
   * stays a moment after the pointer leaves, and shows at once again to a
   * pointer back soon after.
   */
  export let delay = 150;

  /**
   * Specify the order of the rows: as the series are, the top of a stack
   * first, by value, or a comparison of two points.
   * @type {import("./model.js").TooltipSort}
   */
  export let sort = "series";

  /**
   * Specify how many rows show before the rest fold into one "+N more"
   * line. The slot receives the rows that fit, and `hidden` for the count.
   */
  export let maxRows = Number.POSITIVE_INFINITY;

  /**
   * Specify the text of the fold line.
   * @type {(count: number) => string}
   */
  export let moreLabel = (count) => `+${count} more`;

  /** Specify the label of a prior-period row, under `compare` */
  export let priorLabel = "prior";

  import { getContext } from "svelte";
  import { readable } from "svelte/store";
  import ChartTooltipRow from "./ChartTooltipRow.svelte";
  import { CHART_CONTEXT, FACETS_CONTEXT } from "./context.js";
  import { notesAt } from "./notes.js";
  import { withShare } from "./share-texts.js";
  import {
    estimateTooltipSize,
    freeCorner,
    seriesSegments,
  } from "./tooltip-placement.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    shareAt,
    size,
    hover,
    hoverOrigin,
    banded,
    pinned,
    ranges,
    notes,
    tooltipTiming: timing,
  } = getContext(CHART_CONTEXT);

  const { shown } = timing;
  $: x = $hover ? $hover.x : 0;
  $: xLabel = $hover ? $scales.xLabel($hover.x) : "";

  $: timing.configure({ delay });
  $: timing.settle($hover, $hoverOrigin);
  // Inside a facet grid the tooltip sits in a corner of the plot that no
  // series crosses, top left first, so the tooltips of a row line up and
  // cover nothing. When every corner is taken it follows the point as
  // usual. The ruler still marks the hovered x.
  /** @type {import("./context.js").FacetsContext | undefined} */
  const facets = getContext(FACETS_CONTEXT);
  const tooltipAlign = facets ? facets.tooltipAlign : readable("follow");
  /** A narrower facet has its neighbors to spill over, not its own data. */
  const LEAST_FACET = 280;

  // The rows in order, then only as many as fit; the slot sees the same.
  $: ordered = orderPoints(all, sort);
  $: points = ordered.slice(0, Math.max(0, maxRows));
  $: hiddenCount = ordered.length - points.length;
  $: ghostOf = new Map(
    $groups
      .filter((group) => group.ghost !== undefined)
      .map((group) => [
        group.key,
        /** @type {string | number} */ (group.ghost),
      ]),
  );
  // A ghost point is the prior period of its base: it rides under that row.
  $: priors = new Map(
    $hover
      ? $hover.points
          .filter((point) => ghostOf.has(point.series))
          .map((point) => [ghostOf.get(point.series), point])
      : [],
  );
  $: shareTextsHere = $hover ? $shareAt?.($hover.x) : undefined;
  $: all = $hover
    ? $hover.points
        .filter((point) => !ghostOf.has(point.series))
        .map((point) => ({
          ...point,
          value: withShare(
            (point.axis === "y2" ? $scales.y2Value : $scales.yValue)(point.y),
            shareTextsHere?.get(point.series),
          ),
        }))
    : [];
  // `px` runs along the x scale and `py` along the y scale. A horizontal
  // chart draws the x scale down the plot, so the tooltip sits under the
  // hovered row, or over it in the lower half, instead of beside a ruler.
  $: sideways = $scales.horizontal;
  $: half = ($scales.step ?? 0) / 2 + 4;
  $: fixed = $tooltipAlign === "fixed";
  // Depends on the data and the scales only, so hover never rebuilds it.
  $: segments = fixed
    ? seriesSegments($groups, $scales, { toBaseline: $banded })
    : [];
  // The box may sit over the margins: a facet's plot alone is often too
  // small to hold it, and covering a tick beats covering the data.
  $: spot =
    fixed && $hover
      ? freeCorner(
          { x0: 0, y0: 0, x1: $size.width, y1: $size.height },
          estimate,
          segments,
          4,
        )
      : null;
  $: atTop = spot !== null;
  $: isKept = !facets || $size.width >= LEAST_FACET;
  $: above = $hover
    ? !atTop && sideways && $hover.px > ($scales.plot.y0 + $scales.plot.y1) / 2
    : false;
  $: left = $hover
    ? spot
      ? spot.x
      : sideways
        ? $scales.plot.x0
        : $hover.px
    : 0;
  // Sit beside the ruler, on whichever side has more room, and never flip
  // into a wall: past the middle it moves left only when it fits there.
  $: estimate = $hover
    ? estimateTooltipSize(xLabel, [
        ...points.flatMap((point) => {
          const range = rangeOf(point, $ranges, $scales);
          return [
            { label: String(point.series), value: point.value },
            ...(range ? [range] : []),
            ...notesAt($notes, x, point.series).map(asRow),
          ];
        }),
        ...notesAt($notes, x).map(asRow),
      ])
    : { width: 0, height: 0 };
  $: flipped =
    !sideways &&
    !atTop &&
    left > $size.width * 0.6 &&
    left - estimate.width - 12 >= 0;
  $: top = $hover
    ? spot
      ? spot.y
      : sideways
        ? $hover.px + (above ? -half : half)
        : Math.max(
            $scales.plot.y0,
            Math.min(
              ...$hover.points.map((point) => point.py).filter(Number.isFinite),
              $scales.plot.y1,
            ) - 16,
          )
    : 0;

  /**
   * How far a mark says that the value may be off.
   * @param {{ series: string | number; index: number; axis?: "y" | "y2" }} point
   * @param {typeof $ranges} all
   * @param {typeof $scales} scales
   */
  function rangeOf(point, all, scales) {
    const range = all.get(`${point.series}:${point.index}`);
    if (!range) return null;
    const format = point.axis === "y2" ? scales.y2Value : scales.yValue;
    return {
      label: range.label,
      value: range.write(format(range.low), format(range.high)),
    };
  }

  /** @param {string} label */
  function asRow(label) {
    return { label, value: "" };
  }

  /**
   * The prior value, and the change from it as a signed percentage.
   * @param {{ y: number; axis?: "y" | "y2" }} point
   * @param {{ y: number; axis?: "y" | "y2" } | undefined} prior
   * @param {typeof $scales} scales
   */
  function priorValue(point, prior, scales) {
    if (!prior) return "";
    const format = prior.axis === "y2" ? scales.y2Value : scales.yValue;
    const written = format(prior.y);
    if (!Number.isFinite(prior.y) || prior.y <= 0) return written;
    const change = (point.y - prior.y) / prior.y;
    return `${written} (${scales.changeValue(change)})`;
  }

  /**
   * @param {import("./model.js").TooltipPoint[]} list
   * @param {import("./model.js").TooltipSort} by
   */
  function orderPoints(list, by) {
    if (by === "series") return list;
    const copy = [...list];
    if (by === "stack") return copy.reverse();
    if (by === "value") return copy.sort((a, b) => b.y - a.y);
    if (by === "value-asc") return copy.sort((a, b) => a.y - b.y);
    return copy.sort(by);
  }
</script>

<!--
  The chart's live region announces the focused point, so the tooltip is
  hidden from assistive technology instead of announcing every pointer move.
-->
{#if $hover && $shown && points.length > 0}
  <div
    class:bx--viz-chart-tooltip={true}
    class:bx--viz-chart-tooltip--flipped={flipped}
    class:bx--viz-chart-tooltip--above={above}
    class:bx--viz-chart-tooltip--fixed={spot !== null}
    class:bx--viz-chart-tooltip--pinned={$pinned}
    aria-hidden="true"
    style:--bx-viz-before={isKept ? `${left}px` : undefined}
    style:--bx-viz-after={isKept ? `${$size.width - left}px` : undefined}
    style:left="{(left / $size.width) * 100}%"
    style:top="{top}px"
    {...$$restProps}
  >
    <slot {x} {xLabel} {points} hidden={hiddenCount}>
      <div class:bx--viz-chart-tooltip__title={true}>
        {xLabel}
      </div>
      {#each points as point (point.series)}
        {@const range = rangeOf(point, $ranges, $scales)}
        <ChartTooltipRow
          color={point.color}
          label={String(point.series)}
          value={point.value}
        />
        {#if range}
          <ChartTooltipRow indent label={range.label} value={range.value} />
        {/if}
        {#each notesAt($notes, x, point.series) as note (note)}
          <ChartTooltipRow indent label={note} />
        {/each}
        {#if priors.has(point.series)}
          {@const prior = priors.get(point.series)}
          <ChartTooltipRow
            indent
            class="bx--viz-chart-tooltip__prior"
            label={priorLabel}
            value={priorValue(point, prior, $scales)}
          />
        {/if}
      {/each}
      {#if hiddenCount > 0}
        <ChartTooltipRow
          indent
          class="bx--viz-chart-tooltip__more"
          label={moreLabel(hiddenCount)}
        />
      {/if}
    </slot>
    {#each notesAt($notes, x) as note (note)}
      <ChartTooltipRow label={note} />
    {/each}
  </div>
{/if}
