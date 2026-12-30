<script>
  /** @restProps {g} */

  /**
   * Specify the annotations: a point of the data with a short label, and a
   * `kind` that colors the point. The chart keeps every `y` inside its
   * domain. A label takes the nearest place that is clear of the lines.
   * @type {ReadonlyArray<import("./annotation-layout.js").ChartAnnotation>}
   */
  export let items = [];

  import { getContext, onMount } from "svelte";
  import ChartNoteMark from "./ChartNoteMark.svelte";
  import { dataX, placeAnnotations } from "./annotation-layout.js";
  import { CHART_CONTEXT } from "./context.js";
  import { extentOf, holdExtent } from "./extent.js";
  import { holdLimits } from "./hold-limits.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const {
    groups,
    scales,
    banded,
    includeY,
    describeLimit,
    keepClear,
    setNotes,
  } = getContext(CHART_CONTEXT);

  /** The width of a mark, in pixels, without its line. */
  const SIZE = 8;

  const key = {};
  const extent = holdExtent(includeY);
  const limits = holdLimits(describeLimit);
  onMount(() => () => {
    extent.set(null);
    limits.set([]);
    keepClear(key, []);
    setNotes(key, []);
  });

  $: extent.set(extentOf(items.map((item) => item.y)));
  $: noted = items.flatMap(({ x, y, label }, index) => {
    const at = dataX($scales, x);
    return label && Number.isFinite(at) && Number.isFinite(y)
      ? [{ index, x: at, y, label }]
      : [];
  });
  $: limits.set(
    noted.map(({ x, y, label }) => ({ label, points: [{ x, y }] })),
  );
  // Depends on the data and the scales only, so hover never places one again.
  $: placed = placeAnnotations(items, $groups, $scales, $banded).map(
    (place) => ({
      ...place,
      mark: { x: place.x, y: place.y, size: SIZE, kind: place.item.kind },
    }),
  );
  $: marks = new Map(placed.map(({ index, mark }) => [index, mark]));
  $: setNotes(
    key,
    noted.map(({ index, x, label }) => ({ x, label, mark: marks.get(index) })),
  );
  $: keepClear(
    key,
    placed.flatMap(({ label }) => label?.box ?? []),
  );
</script>

<g class:bx--viz-annotations={true} aria-hidden="true" {...$$restProps}>
  {#each placed as { index, item, mark, label } (index)}
    {#if label}
      <line class:bx--viz-annotations__leader={true} {...label.leader} />
      <text
        class:bx--viz-annotations__label={true}
        x={label.text.x}
        y={label.text.y}
        text-anchor={label.text.anchor}
      >
        {item.label}
      </text>
    {/if}
    <ChartNoteMark {mark} />
  {/each}
</g>
