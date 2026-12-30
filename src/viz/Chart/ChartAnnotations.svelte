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
  $: noted = items.flatMap(({ x, y, label }) => {
    const at = dataX($scales, x);
    return label && Number.isFinite(at) && Number.isFinite(y)
      ? [{ x: at, y, label }]
      : [];
  });
  $: limits.set(
    noted.map(({ label, ...point }) => ({ label, points: [point] })),
  );
  $: setNotes(key, noted);
  // Depends on the data and the scales only, so hover never places one again.
  $: placed = placeAnnotations(items, $groups, $scales, $banded);
  $: keepClear(
    key,
    placed.flatMap(({ label }) => label?.box ?? []),
  );
</script>

<g class:bx--viz-annotations={true} aria-hidden="true" {...$$restProps}>
  {#each placed as { index, item, x, y, label } (index)}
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
    <circle
      class:bx--viz-annotations__point={true}
      class:bx--viz-annotations__point--error={item.kind === "error"}
      class:bx--viz-annotations__point--warning={item.kind === "warning"}
      class:bx--viz-annotations__point--success={item.kind === "success"}
      class:bx--viz-annotations__point--info={item.kind === "info"}
      cx={x}
      cy={y}
      r="4"
    />
  {/each}
</g>
