<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
  import type { ComponentProps } from "svelte";

  export let datePickerType: ComponentProps<DatePicker>["datePickerType"] =
    "single";
  export let displayFormat: ComponentProps<DatePicker>["displayFormat"] =
    undefined;
  export let value = "";
  export let valueFrom = "";
  export let valueTo = "";
  export let invalidText = "";
  export let onchange: ((event: CustomEvent) => void) | undefined = undefined;
</script>

<form data-testid="form">
  <DatePicker
    {datePickerType}
    {displayFormat}
    bind:value
    bind:valueFrom
    bind:valueTo
    on:change={(e) => onchange?.(e)}
  >
    <DatePickerInput labelText="Start" {invalidText} />
    {#if datePickerType === "range"}
      <DatePickerInput labelText="End" />
    {/if}
  </DatePicker>
</form>

<output>{datePickerType === "range" ? `${valueFrom}|${valueTo}` : value}</output
>
