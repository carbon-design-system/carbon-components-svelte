<script>
  /**
   * @restProps {div}
   */

  /** Specify a selector to be focused inside the footer when opening the tooltip */
  export let selectorPrimaryFocus = "a[href], button:not([disabled])";

  import { getContext } from "svelte";
  import { readable } from "svelte/store";

  /** @type {null | HTMLDivElement} */
  let footerRef = null;

  const { tooltipOpen, openedByHover } = getContext("carbon:Tooltip") ?? {
    tooltipOpen: readable(false),
    openedByHover: readable(false),
  };

  // Move focus into the footer only when the tooltip was opened via keyboard or
  // programmatically. Focusing on mouse hover would yank focus away from a user
  // who is only pointing at the trigger.
  $: if ($tooltipOpen && !$openedByHover && footerRef) {
    const node = /** @type {HTMLElement | null} */ (
      footerRef.querySelector(selectorPrimaryFocus)
    );
    if (node) node.focus();
  }
</script>

<div bind:this={footerRef} class:bx--tooltip__footer={true} {...$$restProps}>
  <slot />
</div>
