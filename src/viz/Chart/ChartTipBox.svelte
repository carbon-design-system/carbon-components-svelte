<script>
  /**
   * @internal
   * The tooltip of a chart without axes, beside what it is about and in the
   * plot.
   */

  /**
   * Specify what it says, and where in the plot.
   * @type {import("./context.js").ChartTip}
   */
  export let tip;

  /** Specify the width of the plot, in pixels */
  export let width = 0;

  /**
   * Specify the element it is placed in.
   * @type {HTMLElement | null}
   */
  export let plot = null;

  /**
   * Specify the chart around the plot, whose title it can stand over.
   * @type {HTMLElement | null}
   */
  export let figure = null;

  import ChartTooltipRow from "./ChartTooltipRow.svelte";
  import { estimateTooltipSize } from "./tooltip-placement.js";

  $: side = sideOf(tip, width, plot, figure);

  // Toward the middle, so the box stays in the plot.
  /**
   * @param {typeof tip} current
   * @param {number} room
   * @param {typeof plot} place
   * @param {typeof figure} chart
   */
  function sideOf(
    { x, y: [top, bottom], away, title, rows },
    room,
    place,
    chart,
  ) {
    const box = estimateTooltipSize(title, rows);
    if (away && chart && place) {
      const [right, down] = away;
      // It can stand over the title. Sideways the styles keep it in the plot.
      const above =
        place.getBoundingClientRect().top - chart.getBoundingClientRect().top;
      if (down > 0 || above + top >= box.height)
        return { isFlipped: right < 0, isAbove: down < 0 };
    }
    return {
      isFlipped: x > 0.5 && x * room - box.width - 16 >= 0,
      isAbove:
        top + bottom > (place?.clientHeight ?? 0) && top - box.height >= 0,
    };
  }
</script>

<!-- The slider or the table says the same to a screen reader. -->
<div
  class:bx--viz-chart-tooltip={true}
  class:bx--viz-chart-tooltip--flipped={side.isFlipped}
  class:bx--viz-chart-tooltip--above={side.isAbove}
  aria-hidden="true"
  style:--bx-viz-before="{tip.x * width}px"
  style:--bx-viz-after="{(1 - tip.x) * width}px"
  style:left="{tip.x * 100}%"
  style:top="{tip.y[side.isAbove ? 0 : 1]}px"
>
  {#if tip.title}
    <div class:bx--viz-chart-tooltip__title={true}>{tip.title}</div>
  {/if}
  <!-- Two rows can say the same. -->
  <!-- eslint-disable-next-line svelte/no-index-key -->
  {#each tip.rows as { label, value, color }, i (i)}
    <ChartTooltipRow
      {label}
      {value}
      {color}
      indent={tip.rows.some((row) => row.color)}
    />
  {/each}
</div>
