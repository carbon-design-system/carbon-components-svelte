<script>
  /** @restProps {g} */

  /**
   * Specify the ticks, left to right.
   * @type {ReadonlyArray<{ value: number; x: number }>}
   */
  export let ticks = [];

  /**
   * Specify how a tick is written.
   * @type {(value: number) => string}
   */
  export let write = String;

  /** Specify where the grid lines start */
  export let top = 0;

  /** Specify where the grid lines end, above the labels */
  export let bottom = 0;

  /** Specify the title, written under the middle of the labels */
  export let title = "";

  /** Specify the width of the plot, in pixels */
  export let width = 0;

  import { labelWidth } from "./label-layout.js";

  const LABEL_GAP = 8;

  $: labels = thin(ticks, write);

  /**
   * Leaves out a label that would touch the one before it.
   * @param {typeof ticks} all
   * @param {typeof write} say
   */
  function thin(all, say) {
    let end = Number.NEGATIVE_INFINITY;
    return all.map(({ value, x }) => {
      const text = say(value);
      const half = labelWidth(text) / 2;
      if (x - half < end + LABEL_GAP) return { value, x, text: "" };
      end = x + half;
      return { value, x, text };
    });
  }
</script>

<g {...$$restProps}>
  {#each labels as { value, x, text } (value)}
    <line class:bx--viz-grid__line={true} x1={x} x2={x} y1={top} y2={bottom} />
    {#if text}
      <text
        class:bx--viz-axis__label={true}
        {x}
        y={bottom + 16}
        text-anchor="middle"
      >
        {text}
      </text>
    {/if}
  {/each}
  {#if title}
    <text
      class:bx--viz-axis__title={true}
      x={width / 2}
      y={bottom + 38}
      text-anchor="middle"
    >
      {title}
    </text>
  {/if}
</g>
