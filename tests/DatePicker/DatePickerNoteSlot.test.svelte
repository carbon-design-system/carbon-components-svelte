<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
</script>

<DatePicker
  datePickerType="single"
  value="12/08/2026"
  dayNote={(date) => (date.getDate() === 8 ? "Two other windows" : undefined)}
>
  <DatePickerInput labelText="Date" />
  <svelte:fragment slot="note" let:date let:note>
    <b>{date.getDate()}</b>: {note}
  </svelte:fragment>
</DatePicker>
