<script>
  /**
   * What a full-width DatePicker looks like, for a component that loads
   * DatePicker on demand. It has the same markup, so the same styles apply,
   * and nobody can focus it.
   */

  /** @type {ReadonlyArray<{ value: string; placeholder: string }>} */
  export let fields;

  /** @type {"sm" | "md"} */
  export let size = "md";

  export let disabled = false;

  export let readonly = false;

  import BuiltinCalendar from "../icons/Calendar.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Calendar = BuiltinCalendar } = getIconContext();
</script>

<div inert class:bx--form-item={true}>
  <div
    class:bx--date-picker={true}
    class:bx--date-picker--full-width={true}
    class:bx--date-picker--single={fields.length === 1}
    class:bx--date-picker--range={fields.length > 1}
  >
    <!-- eslint-disable-next-line svelte/no-index-key -- the first and the last day keep their places -->
    {#each fields as { value, placeholder }, index (index)}
      <div class:bx--date-picker-container={true}>
        <div
          class:bx--date-picker-input__wrapper={true}
          class:bx--date-picker-input__wrapper--readonly={readonly}
          class:bx--date-picker-input__wrapper--disabled={disabled}
        >
          <input
            type="text"
            tabindex="-1"
            {value}
            {placeholder}
            {disabled}
            {readonly}
            class:bx--date-picker__input={true}
            class:bx--date-picker__input--with-icon={true}
            class:bx--date-picker__input--sm={size === "sm"}
          />
          <Calendar class="bx--date-picker__icon" />
        </div>
      </div>
    {/each}
  </div>
</div>
