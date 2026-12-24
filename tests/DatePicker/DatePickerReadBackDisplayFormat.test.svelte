<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
</script>

<DatePicker
  datePickerType="single"
  displayFormat="F j, Y"
  readBack="always"
  value="12/14/2026"
>
  <DatePickerInput labelText="Date" />
</DatePicker>
