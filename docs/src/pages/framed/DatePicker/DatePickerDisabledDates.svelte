<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const now = new Date();
  const disabledDates = [5, 15, 25].map(
    (day) => new Date(now.getFullYear(), now.getMonth(), day),
  );
</script>

<DatePicker datePickerType="single" {disabledDates} on:change>
  <DatePickerInput labelText="Delivery date" placeholder="mm/dd/yyyy" />
</DatePicker>
