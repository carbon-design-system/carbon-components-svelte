<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";
</script>

<DatePicker datePickerType="single" monthSelect on:change>
  <DatePickerInput labelText="Contract date" placeholder="mm/dd/yyyy" />
</DatePicker>
