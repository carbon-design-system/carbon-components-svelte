<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
  import DatePickerStandIn from "carbon-components-svelte/DatePicker/DatePickerStandIn.svelte";

  export let range = false;
  export let size: "sm" | "md" = "md";
  export let disabled = false;
  export let readonly = false;

  const field = { value: "", placeholder: "Choose" };
</script>

<div id="real">
  <DatePicker datePickerType={range ? "range" : "single"} fullWidth>
    {#each range ? [0, 1] : [0] as index (index)}
      <DatePickerInput
        {size}
        {disabled}
        {readonly}
        hideLabel
        labelText="Day"
        placeholder={field.placeholder}
      />
    {/each}
  </DatePicker>
</div>
<div id="stand-in">
  <DatePickerStandIn
    fields={range ? [field, field] : [field]}
    {size}
    {disabled}
    {readonly}
  />
</div>
