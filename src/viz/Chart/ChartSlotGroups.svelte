<script>
  /**
   * @template {{ key: string; slot: number }} [Shape=any]
   */

  /**
   * @restProps {g}
   * @slot {{ shape: Shape; isSelected: boolean }}
   */

  /**
   * Specify what to draw, one shape per slot of the x scale.
   * @type {ReadonlyArray<Shape>}
   */
  export let shapes = [];

  import { getContext, onMount } from "svelte";
  import { contextColors } from "../utils/page-colors.js";
  import { CHART_CONTEXT } from "./context.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, hover, useBand, clip, highlight, selectedKeys } =
    getContext(CHART_CONTEXT);

  // Asked for up front, so the server render has the slots.
  const releaseBand = useBand();
  onMount(() => releaseBand);

  $: color = $groups.find((group) => !group.hidden)?.color;
  $: context = contextColors($scales.categories, $highlight);
  $: selected = slotsOf($groups, $selectedKeys);

  /**
   * The slots with a selected point of any series.
   * @param {typeof $groups} list
   * @param {typeof $selectedKeys} keys
   */
  function slotsOf(list, keys) {
    /** @type {Set<number>} */
    const slots = new Set();
    if (keys.size === 0) return slots;
    for (const group of list) {
      group.keys.forEach((key, i) => {
        if (keys.has(`${group.key}:${key}`)) slots.add(group.xs[i]);
      });
    }
    return slots;
  }
</script>

<g clip-path={$clip} style:--bx-viz-color={color} {...$$restProps}>
  {#each shapes as shape (shape.key)}
    <g
      class:bx--viz-slot={true}
      class:bx--viz-slot--dimmed={$hover !== null && $hover.x !== shape.slot}
      class:bx--viz-slot--selected={selected.has(shape.slot)}
      style:--bx-viz-color={context[shape.key]}
    >
      <slot {shape} isSelected={selected.has(shape.slot)} />
    </g>
  {/each}
</g>
