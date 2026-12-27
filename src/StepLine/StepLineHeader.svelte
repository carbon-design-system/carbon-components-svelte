<script>
  /**
   * @restProps {div}
   */

  /**
   * Specify the names of the steps, in the order of the lines below.
   * @type {ReadonlyArray<string>}
   */
  export let labels = [];

  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
</script>

<div
  class:bx--step-line-header={true}
  style:--ccs-step-line-steps={labels.length}
  {...$$restProps}
>
  <!-- eslint-disable-next-line svelte/no-index-key -- a step is its place in the line -->
  {#each labels as label, index (index)}
    <span
      dir="auto"
      class:bx--step-line-header__label={true}
      use:titleWhenTruncated>{label}</span
    >
  {/each}
</div>
