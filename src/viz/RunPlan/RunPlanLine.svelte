<script>
  /**
   * Specify whether the run took the line, or set to `null` where the run ends.
   * @type {import("../utils/plan.js").PlanLine}
   */
  export let line = "open";

  /**
   * Specify the line that comes from the branches above, or before in a
   * vertical plan.
   * @type {import("../utils/plan.js").PlanLine}
   */
  export let up = null;

  /**
   * Specify the line that comes from the branches below, or after in a
   * vertical plan.
   * @type {import("../utils/plan.js").PlanLine}
   */
  export let down = null;

  /** Set to `true` where the lines of the branches come together again */
  export let out = false;
</script>

<span
  class:bx--viz-plan__line={line !== null}
  class:bx--viz-plan__line--taken={line === "taken"}
  class:bx--viz-plan__stub={true}
  class:bx--viz-plan__stub--out={out}
  class:bx--viz-plan__stub--end={line === null}
  aria-hidden="true"
>
  {#if up}
    <span
      class:bx--viz-plan__rail={true}
      class:bx--viz-plan__rail--up={true}
      class:bx--viz-plan__rail--taken={up === "taken"}
    ></span>
  {/if}
  {#if down}
    <span
      class:bx--viz-plan__rail={true}
      class:bx--viz-plan__rail--down={true}
      class:bx--viz-plan__rail--taken={down === "taken"}
    ></span>
  {/if}
</span>
