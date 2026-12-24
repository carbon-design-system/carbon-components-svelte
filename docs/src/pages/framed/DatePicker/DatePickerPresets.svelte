<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const addDays = (date, days) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

  const presets = [
    { label: "Today", value: ({ today }) => today },
    { label: "Tomorrow", value: ({ today }) => addDays(today, 1) },
    {
      label: "Next Monday",
      value: ({ today }) => addDays(today, 7 - ((today.getDay() + 6) % 7)),
    },
  ];
</script>

<DatePicker datePickerType="single" {presets} on:change>
  <DatePickerInput labelText="Start date" placeholder="mm/dd/yyyy" />
</DatePicker>
