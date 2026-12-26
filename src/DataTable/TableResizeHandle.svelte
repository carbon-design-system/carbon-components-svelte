<script>
  /** The handle at the end of a column header. `DataTableResize` moves it. */

  export let id = "";

  /** The id of the column's name. */
  export let labelId = "";

  export let label = "";

  /** @type {{ width?: number; min: number; max: number }} */
  export let resize;
</script>

<!-- A separator that takes the focus is a widget (WAI-ARIA window splitter). -->
<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
<div
  {id}
  role="separator"
  tabindex="0"
  aria-orientation="vertical"
  aria-label={label}
  aria-labelledby="{id} {labelId}"
  aria-valuenow={resize.width === undefined
    ? undefined
    : Math.round(resize.width)}
  aria-valuemin={resize.min}
  aria-valuemax={resize.max}
  class:bx--table-resize__handle={true}
></div>
