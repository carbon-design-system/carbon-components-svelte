<script>
  import BuiltinCalendar from "../icons/Calendar.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Calendar = BuiltinCalendar } = getIconContext();

  /** Set to `true` to use the range variant */
  export let range = false;
</script>

<div
  class:bx--form-item={true}
  class:bx--date-picker--fluid__skeleton={true}
  class:bx--date-picker--fluid__skeleton--range={range}
  {...$$restProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  {#each range ? [0, 1] : [0] as field (field)}
    <div class:bx--date-picker--fluid__skeleton--container={true}>
      <span class:bx--label={true} class:bx--skeleton={true}></span>
      <div class:bx--skeleton={true} class:bx--text-input={true}></div>
      <Calendar class="bx--date-picker__icon" />
    </div>
  {/each}
</div>
