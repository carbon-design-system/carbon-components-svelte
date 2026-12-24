<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const today = new Date();
  const expires = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 12,
  );
  const value = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(expires);
</script>

<DatePicker fluid datePickerType="single" readBack="always" {value}>
  <DatePickerInput labelText="Certificate expires" placeholder="mm/dd/yyyy" />
</DatePicker>
