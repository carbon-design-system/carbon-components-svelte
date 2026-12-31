<script>
  import {
    DatePicker,
    DatePickerInput,
    naturalDate,
  } from "carbon-components-svelte";
</script>

<DatePicker datePickerType="single" readBack="always" parseText={naturalDate}>
  <DatePickerInput
    labelText="Start"
    helperText="A date, or words such as in 2 weeks"
    placeholder="mm/dd/yyyy"
  />
</DatePicker>
