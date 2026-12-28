<script>
  /**
   * The date of a condition. `ConditionBuilder` loads it when a field needs it.
   * @event {string} change - The day, as "2026-12-31"
   */

  /** @type {string} */
  export let id;

  /** @type {Extract<import("./condition-model.js").ConditionField, { type: "date" }>} */
  export let field;

  /** The day, as "2026-12-31" */
  export let value = "";

  /** @type {string} */
  export let locale;

  export let labelText = "";

  export let placeholder = "";

  export let disabled = false;

  export let readonly = false;

  import { createEventDispatcher } from "svelte";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";
  import { dateFormatOf } from "./condition-model.js";

  const dispatch = createEventDispatcher();
</script>

<DatePicker
  id="{id}-calendar"
  datePickerType="single"
  dateFormat="Y-m-d"
  displayFormat={dateFormatOf(locale)}
  fullWidth
  {locale}
  minDate={field.min ?? null}
  maxDate={field.max ?? null}
  {value}
  on:change={({ detail }) =>
    dispatch(
      "change",
      String(typeof detail === "string" ? detail : detail.dateStr),
    )}
>
  <DatePickerInput
    id="{id}-value"
    size="md"
    hideLabel
    {labelText}
    {placeholder}
    {disabled}
    {readonly}
  />
</DatePicker>
