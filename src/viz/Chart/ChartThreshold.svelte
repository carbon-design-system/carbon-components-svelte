<script>
  /** @restProps {g} */

  /**
   * Specify the y value to mark.
   * The chart keeps it inside the y domain.
   * @type {number}
   */
  export let y;

  /**
   * Specify a second y value to mark a range, such as an acceptable band.
   * The space between `y` and `to` is shaded, and both stay inside the
   * y domain. The rule is drawn at `y`.
   * @type {number | undefined}
   */
  export let to = undefined;

  /**
   * Specify the label, drawn at the end of the rule. A screen reader hears it
   * with the value in the chart's description.
   */
  export let label = "";

  /**
   * Specify the kind, which sets the color.
   * @type {"error" | "warning" | "success" | "info"}
   */
  export let kind = "error";

  /**
   * Specify which y axis the value is on: the first, or the secondary one a
   * `secondary` series uses.
   * @type {"y" | "y2"}
   */
  export let axis = "y";

  /**
   * Specify the end of the rule its label sits at. `"start"` keeps it clear
   * of a line that meets the rule on the right, as a forecast does.
   * @type {"start" | "end"}
   */
  export let labelAlign = "end";

  /**
   * Specify the side of the rule its label sits on. It takes the other side
   * where this one has no room.
   * @type {"above" | "below"}
   */
  export let labelPosition = "above";

  import { getContext, onMount } from "svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { labelWidth } from "./label-layout.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, size, includeY, reserveMargin, describeLimit } =
    getContext(CHART_CONTEXT);

  /** Keeps the label off the axis: `$carbon--spacing-03`. */
  const INSET = 8;
  const LABEL_GAP = 6;
  /** From the baseline of the label to the top of its letters. */
  const LABEL_ASCENT = 10;

  /** @type {Array<() => void>} */
  let releases = [];
  let registered = "";

  // Registering changes the domain, which can run this again: only act when
  // a value itself moved.
  /**
   * @param {number} from
   * @param {number | undefined} end
   * @param {"y" | "y2"} on
   * @param {string} name
   */
  function register(from, end, on, name) {
    const key = JSON.stringify([from, end, on, name]);
    if (key === registered) return;
    registered = key;
    for (const release of releases) release();
    releases = [];
    if (!Number.isFinite(from)) return;
    releases.push(includeY(from, on));
    if (end !== undefined) releases.push(includeY(end, on));
    if (name)
      releases.push(describeLimit({ label: name, from, to: end, axis: on }));
  }

  /** @type {(() => void) | undefined} */
  let releaseMargin;

  // In a horizontal chart the label sits above the plot, clear of the bars.
  // Reserving rebuilds the scales, which runs this again: only act on a change.
  /** @param {boolean} needed */
  function reserve(needed) {
    if (needed === Boolean(releaseMargin)) return;
    releaseMargin?.();
    releaseMargin = needed ? reserveMargin("top", 12, "threshold") : undefined;
  }

  $: end = typeof to === "number" && Number.isFinite(to) ? to : undefined;
  $: register(y, end, axis, label);
  $: reserve(Boolean(label) && $scales.horizontal);
  $: scale = axis === "y2" ? $scales.y2 : $scales.y;
  $: plot = $scales.plot;
  $: py = scale ? scale.map(y) : Number.NaN;
  $: pTo = scale && end !== undefined ? scale.map(end) : Number.NaN;
  $: half = labelWidth(label) / 2;
  $: above =
    labelPosition === "above"
      ? py - LABEL_GAP - LABEL_ASCENT >= 0
      : py + LABEL_GAP + LABEL_ASCENT > plot.y1;
  $: place = $scales.horizontal
    ? {
        x: Math.max(half, Math.min($size.width - half, py)),
        y: plot.y0 - LABEL_GAP,
        anchor: "middle",
      }
    : {
        x: labelAlign === "start" ? plot.x0 + INSET : plot.x1 - INSET,
        y: above ? py - LABEL_GAP : py + LABEL_GAP + LABEL_ASCENT,
        anchor: labelAlign,
      };

  onMount(() => () => {
    for (const release of releases) release();
    releaseMargin?.();
  });
</script>

{#if Number.isFinite(py)}
  <g
    class:bx--viz-threshold={true}
    class:bx--viz-threshold--warning={kind === "warning"}
    class:bx--viz-threshold--success={kind === "success"}
    class:bx--viz-threshold--info={kind === "info"}
    aria-hidden="true"
    {...$$restProps}
  >
    {#if Number.isFinite(pTo)}
      <rect
        class:bx--viz-threshold__range={true}
        x={$scales.horizontal ? Math.min(py, pTo) : plot.x0}
        y={$scales.horizontal ? plot.y0 : Math.min(py, pTo)}
        width={$scales.horizontal ? Math.abs(pTo - py) : plot.x1 - plot.x0}
        height={$scales.horizontal ? plot.y1 - plot.y0 : Math.abs(pTo - py)}
      />
    {/if}
    <line
      class:bx--viz-threshold__line={true}
      x1={$scales.horizontal ? py : plot.x0}
      x2={$scales.horizontal ? py : plot.x1}
      y1={$scales.horizontal ? plot.y0 : py}
      y2={$scales.horizontal ? plot.y1 : py}
    />
    {#if label}
      <text
        class:bx--viz-threshold__label={true}
        x={place.x}
        y={place.y}
        text-anchor={place.anchor}
      >
        {label}
      </text>
    {/if}
  </g>
{/if}
