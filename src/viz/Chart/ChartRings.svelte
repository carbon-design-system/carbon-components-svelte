<script>
  /**
   * @event {{ index: number }} hover Fires when the pointer or a key moves to another arc, and with `-1` when it leaves.
   * @event {{ index: number; originalEvent: Event }} select Fires when an arc is activated by click, Enter or Space. Requires `selectable`.
   * @event {null} up Fires when the button in the center is pressed.
   * @event {{ key: string | number; isolate: boolean }} toggle Fires when a name in the legend is pressed.
   */

  /**
   * @extendProps {"./ChartFrame.svelte"} ChartFrameProps
   */

  /**
   * What the chart draws, in the order of the keys: a part comes after the
   * one that it is a part of. Without any, one ring stands for the whole.
   * @type {ReadonlyArray<import("./ring-geometry.js").ChartRingPart>}
   */
  export let parts = [];

  /**
   * What the hole says.
   * @type {{ name: string; value: string }}
   */
  export let center = { name: "", value: "" };

  /** The name of the button in the hole, or an empty string for none. */
  export let up = "";

  /** Set to `true` to show the `center` slot in place of `center`. */
  export let hasCenterSlot = false;

  export let title = "";

  /** @type {"chart" | "table"} */
  export let view = "chart";

  export let diameter = 320;

  /** The hole as a share of the radius. */
  export let innerRadius = 0.3;

  /** Set to `true` to draw each ring lighter than the one inside of it. */
  export let faded = false;

  export let selectable = false;

  /**
   * The id of the selected part.
   * @type {string | null}
   */
  export let selected = null;

  export let selectedLabel = "selected";

  export let error = false;

  export let empty = false;

  export let errorText = "Could not load this chart";

  export let emptyText = "No data";

  /** @type {null | HTMLElement} */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { measureLabels } from "../utils/label-measure.js";
  import { pointerTip } from "../utils/pointer-tip.js";
  import ChartFrame from "./ChartFrame.svelte";
  import { labelWidth } from "./label-layout.js";
  import { holeText, ringArcs, wayTo } from "./ring-geometry.js";

  const dispatch = createEventDispatcher();

  /** The value is 20px, and the estimate is for 12px. */
  const VALUE_SCALE = 20 / 12;
  const WHOLE = { ring: 0, x0: 0, x1: 100 };

  let measured = 0;
  /** What a fullscreen chart leaves for the plot, or 0. */
  let room = 0;
  /** Index of the arc under the pointer or the keys, or -1. */
  let active = -1;
  /**
   * The group under the pointer in the legend.
   * @type {string | number | null}
   */
  let pointed = null;
  /**
   * Where the pointer is, or `null` for the keys.
   * @type {ReturnType<typeof pointerTip> | null}
   */
  let pointer = null;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let nameWidth = labelWidth;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let valueWidth = (text) => labelWidth(text) * VALUE_SCALE;

  $: widest = room || diameter;
  $: side = Math.min(measured || widest, widest);
  $: ({ hole, arcs } = ringArcs(parts, { side, innerRadius, faded }));
  // A part can go while the pointer is on it.
  $: if (active >= parts.length) active = -1;
  $: hovered = parts[active];
  $: lit = hovered
    ? wayTo(parts, hovered)
    : new Set(
        parts.filter(({ key }) => key === pointed).map((part) => part.id),
      );
  $: outline = selectable
    ? arcs[parts.findIndex(({ id }) => id === selected)]
    : undefined;
  $: words = holeText(
    hole,
    center.name ? nameWidth(center.name) : 0,
    valueWidth(center.value),
  );
  $: stops =
    parts.length > 0
      ? parts.map((part) =>
          [
            `${part.name}: ${part.value}`,
            part.share,
            ...part.path,
            ...(selectable && part.id === selected ? [selectedLabel] : []),
          ].join(", "),
        )
      : [`${center.name}: ${center.value}`];
  $: tip = hovered && {
    ...(pointer ?? {
      x: arcs[active].x / side,
      y: /** @type {[number, number]} */ ([arcs[active].y, arcs[active].y]),
    }),
    title: hovered.path.join(" \u203a "),
    rows: [
      {
        label: hovered.name,
        value: `${hovered.value} (${hovered.share})`,
        color: hovered.color,
      },
    ],
  };

  /** @param {number} index */
  function setActive(index) {
    if (index === active || index >= parts.length) return;
    active = index;
    dispatch("hover", { index });
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (selectable) dispatch("select", { index, originalEvent });
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  bind:pointed
  {title}
  width={side}
  height={side}
  diameter={widest}
  {stops}
  {active}
  tip={tip ?? null}
  {error}
  {empty}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
  on:toggle
  on:step={({ detail: { index } }) => {
    pointer = null;
    setActive(index);
  }}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-rings={true}
    class:bx--viz-rings--dimmed={lit.size > 0}
    class:bx--viz-rings--selectable={selectable}
    on:mousemove={(event) => (pointer = pointerTip(event))}
  >
    {#if parts.length === 0}
      <path
        class:bx--viz-rings__whole={true}
        d={ringArcs([WHOLE], { side, innerRadius, faded }).arcs[0].d}
      />
    {/if}
    {#each parts as part, index (part.id)}
      <!-- svelte-ignore a11y-click-events-have-key-events -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <path
        class:bx--viz-rings__arc={true}
        class:bx--viz-rings__arc--lit={lit.has(part.id)}
        style:--bx-viz-color={part.color}
        d={arcs[index].d}
        fill-opacity={arcs[index].opacity}
        on:mouseenter={() => setActive(index)}
        on:mouseleave={() => setActive(-1)}
        on:click={(event) => select(index, event)}
      />
    {/each}
    <!-- Last, so no other arc covers the line. -->
    {#if outline}
      <path
        class:bx--viz-rings__outline={true}
        class:bx--viz-rings__outline--around={true}
        d={outline.d}
      />
      <path class:bx--viz-rings__outline={true} d={outline.d} />
    {/if}
  </g>
  <text
    class:bx--viz-rings__name={true}
    use:measureLabels={(measure) => (nameWidth = measure)}
  />
  <text
    class:bx--viz-rings__value={true}
    use:measureLabels={(measure) => (valueWidth = measure)}
  />
  {#if !hasCenterSlot}
    {#if words.hasName}
      <text
        class:bx--viz-rings__name={true}
        x={side / 2}
        y={side / 2 - 8}
        text-anchor="middle"><tspan>{center.name}</tspan></text
      >
    {/if}
    {#if words.hasValue}
      <text
        class:bx--viz-rings__value={true}
        x={side / 2}
        y={side / 2 + (words.hasName ? 15 : 7)}
        text-anchor="middle"><tspan>{center.value}</tspan></text
      >
    {/if}
  {/if}
  <svelte:fragment slot="over">
    {#if hasCenterSlot}
      <div
        class:bx--viz-rings__center={true}
        style:--bx-viz-hole="{hole * 2}px"
      >
        <slot name="center" />
      </div>
    {:else if up}
      <button
        type="button"
        class:bx--viz-rings__center={true}
        class:bx--viz-rings__up={true}
        style:--bx-viz-hole="{hole * 2}px"
        aria-label={up}
        on:click={() => dispatch("up")}
      ></button>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="above"><slot name="above" /></svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
