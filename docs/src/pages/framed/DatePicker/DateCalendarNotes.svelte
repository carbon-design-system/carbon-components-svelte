<script>
  import { DateCalendar } from "carbon-components-svelte";

  // Free tables by day of the month, as a restaurant might show them.
  const tables = new Map([
    [5, 1],
    [9, 0],
    [12, 2],
    [18, 0],
    [24, 2],
  ]);

  let value = null;

  function dayNote(date) {
    const free = tables.get(date.getDate());
    return free ? `${free} free ${free === 1 ? "table" : "tables"}` : undefined;
  }
</script>

<DateCalendar
  bind:value
  {dayNote}
  noteLegendText="Few tables left"
  isDateDisabled={(date) =>
    tables.get(date.getDate()) === 0 ? "No free tables" : false}
/>
