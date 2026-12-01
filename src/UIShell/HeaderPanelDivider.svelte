<script>
  /**
   * @restProps {li} Rest props are spread to the li that holds the rule, which renders with or without a label.
   */
</script>

{#if $$slots.default}
  <li class:bx--header-panel-divider={true}><slot /></li>
{/if}
<li {...$$restProps}><hr class:bx--switcher__item--divider={true} /></li>
