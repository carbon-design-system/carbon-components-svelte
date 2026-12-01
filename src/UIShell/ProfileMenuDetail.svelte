<script>
  /**
   * @restProps {div}
   */

  import { useId } from "../utils/id-scope.js";

  /**
   * Specify the label describing the value (for example, "Plan" or "Location").
   * @type {string | undefined}
   */
  export let label = undefined;

  /**
   * Set an id for the top-level element.
   * The label id derives from it as `{id}-label`.
   */
  export let id = useId("profile-menu-detail");
</script>

<div {id} class:bx--profile-menu__detail={true} {...$$restProps}>
  <div class:bx--profile-menu__detail-text={true}>
    <span id="{id}-label" class:bx--profile-menu__detail-label={true}
      >{label}</span
    >
    <span
      aria-labelledby="{id}-label"
      class:bx--profile-menu__detail-value={true}
    >
      <slot />
    </span>
  </div>
  {#if $$slots.action}
    <span class:bx--profile-menu__detail-action={true}>
      <slot name="action" />
    </span>
  {/if}
</div>
