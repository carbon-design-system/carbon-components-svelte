<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const now = new Date();
  const day = (date) => new Date(now.getFullYear(), now.getMonth(), date);
  const disabledDates = [
    { from: day(18), to: day(22), reason: "Change freeze" },
    { match: day(11), reason: "Public holiday" },
    {
      match: (date) => date.getDay() === 0,
      reason: "No changes on Sundays",
    },
  ];
</script>

<DatePicker datePickerType="single" {disabledDates} on:change>
  <DatePickerInput labelText="Change window" placeholder="mm/dd/yyyy" />
</DatePicker>
