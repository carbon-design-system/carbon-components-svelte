<script>
  import { DatePicker, DatePickerInput } from "carbon-components-svelte";

  const now = new Date();
  /** @type {Record<number, string | { text: string, kind: "warning" }>} */
  const notes = {
    8: { text: "Two other windows", kind: "warning" },
    14: "Release day",
  };

  function dayNote(date) {
    if (date.getMonth() !== now.getMonth()) return undefined;
    return notes[date.getDate()];
  }
</script>

<DatePicker datePickerType="single" {dayNote} on:change>
  <DatePickerInput labelText="Change window" placeholder="mm/dd/yyyy" />
</DatePicker>
