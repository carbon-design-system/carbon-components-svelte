<script>
  /**
   * @restProps {div}
   */

  /**
   * Specify what the colors show, such as "Capacity used".
   * @type {string}
   */
  export let labelText;

  /**
   * Specify the text of each step, from low to high: five for "blue", "teal"
   * and "change", and one for "warning".
   * @type {ReadonlyArray<string>}
   */
  export let steps = [];

  /**
   * Specify the colors. Use the `scale` of the cells.
   * @type {"blue" | "teal" | "change" | "warning"}
   */
  export let scale = "blue";

  /** Set an id for the label */
  export let id = useId("heat-legend");

  import BuiltinWarningAltFilled from "../../icons/WarningAltFilled.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { useId } from "../../utils/id-scope.js";

  const { WarningAltFilled = BuiltinWarningAltFilled } = getIconContext();
</script>

<div class:bx--heat-legend={true} {...$$restProps}>
  <span {id}>{labelText}</span>
  <ul class:bx--heat-legend__steps={true} aria-labelledby={id}>
    {#each steps as step, index (step)}
      <li class:bx--heat-legend__step={true}>
        <span
          class:bx--heat-legend__swatch={true}
          data-scale={scale}
          data-step={index + 1}
          aria-hidden="true"
        >
          {#if scale === "warning"}
            <WarningAltFilled size={12} />
          {/if}
        </span>
        <span dir="auto">{step}</span>
      </li>
    {/each}
  </ul>
</div>
