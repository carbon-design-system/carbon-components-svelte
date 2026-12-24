<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<DatePicker>;

  export let datePickerType: "simple" | "single" | "range" = "simple";
  export let dateFormat = "d/m/Y";
  export let locale: Props["locale"] = "en";
  export let readBack: Props["readBack"] = "ambiguous";
  export let customText = false;
  export let maxDate: Props["maxDate"] = null;
  export let value = "";
  export let helperText = "";
  export let invalid = false;
  export let fluid = false;
  export let onChange: (() => void) | undefined = undefined;
  export let onOpen: (() => void) | undefined = undefined;

  function customReadBackText(date: Date) {
    return `Read as ${date.getDate()}`;
  }

  $: textProps = customText ? { readBackText: customReadBackText } : {};
</script>

<DatePicker
  {datePickerType}
  {dateFormat}
  {locale}
  {readBack}
  {maxDate}
  {fluid}
  bind:value
  {...textProps}
  on:change={() => onChange?.()}
  on:open={() => onOpen?.()}
>
  <DatePickerInput
    labelText="Date"
    {helperText}
    {invalid}
    invalidText="Enter a date"
  />
  {#if datePickerType === "range"}
    <DatePickerInput labelText="End date" />
  {/if}
</DatePicker>
