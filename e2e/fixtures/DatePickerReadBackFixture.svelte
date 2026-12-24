<script lang="ts">
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const now = new Date();

  function inDays(days: number) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  }

  function format(date: Date) {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
</script>

<div
  data-testid="read-back"
  style="display: grid; gap: 2rem; grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));"
>
  <DatePicker datePickerType="single" readBack="always">
    <DatePickerInput
      labelText="Start"
      placeholder="mm/dd/yyyy"
      helperText="The first day the rule is on."
    />
  </DatePicker>
  <DatePicker
    datePickerType="single"
    readBack="always"
    value={format(inDays(12))}
  >
    <DatePickerInput
      labelText="Maintenance window"
      placeholder="mm/dd/yyyy"
      helperText="The first day the rule is on."
    />
  </DatePicker>
  <DatePicker
    datePickerType="range"
    readBack="always"
    valueFrom={format(inDays(1))}
    valueTo={format(inDays(75))}
  >
    <DatePickerInput labelText="Freeze from" placeholder="mm/dd/yyyy" />
    <DatePickerInput labelText="Freeze to" placeholder="mm/dd/yyyy" />
  </DatePicker>
  <DatePicker
    fluid
    datePickerType="single"
    readBack="always"
    value={format(inDays(12))}
  >
    <DatePickerInput labelText="Certificate expires" />
  </DatePicker>
  <DatePicker
    fluid
    datePickerType="range"
    readBack="always"
    valueFrom={format(inDays(1))}
    valueTo={format(inDays(75))}
  >
    <DatePickerInput labelText="Freeze from" />
    <DatePickerInput labelText="Freeze to" />
  </DatePicker>
</div>
