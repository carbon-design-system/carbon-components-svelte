<script>
  /**
   * @slot {{}} labelChildren
   * @restProps {li} Rest props are spread to the root li, except `aria-label`, `aria-labelledby`, and `aria-describedby`, which go on the list. A consumer `aria-label` or `aria-labelledby` replaces the list's label.
   */

  /**
   * Specify the group label.
   * Alternatively, use the "labelChildren" slot.
   */
  export let label = "";

  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { useId } from "../utils/id-scope.js";

  const labelId = useId("header-panel-group", "ccs-header-panel-group");

  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: rootProps,
  } = splitAriaNaming($$restProps));
  $: listLabelledBy =
    ariaLabelledBy ??
    (!ariaLabel && (label || $$slots.labelChildren) ? labelId : undefined);
</script>

<!--
  A labelled group of `HeaderPanelLink`s inside `HeaderPanelLinks`.
  The visible label is `aria-hidden` and names the nested list through
  `aria-labelledby`, so screen readers announce it once, as the list name.
  The rule is decorative, so it is hidden too.
-->
<li class:bx--header-panel-group={true} {...rootProps}>
  {#if label || $$slots.labelChildren}
    <div id={labelId} aria-hidden="true" class:bx--header-panel-divider={true}>
      <slot name="labelChildren">{label}</slot>
    </div>
  {/if}
  <hr aria-hidden="true" class:bx--switcher__item--divider={true} />
  <ul
    aria-label={ariaLabel}
    aria-labelledby={listLabelledBy}
    aria-describedby={ariaDescribedBy}
    class:bx--header-panel-group__list={true}
  >
    <slot />
  </ul>
</li>
