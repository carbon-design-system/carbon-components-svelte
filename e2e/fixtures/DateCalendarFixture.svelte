<script lang="ts">
  import { DateCalendar } from "carbon-components-svelte";

  const today = new Date(2026, 11, 2);
</script>

<div class="calendars">
  <DateCalendar
    data-testid="notes"
    {today}
    value={new Date(2026, 11, 10)}
    minDate={today}
    dayNote={(date) =>
      [8, 11].includes(date.getDate())
        ? "2 free times"
        : date.getDate() === 15
          ? { text: "Storm warning", kind: "warning" }
          : undefined}
    noteLegendText="Few times left"
    isDateDisabled={(date) => date.getDay() % 6 === 0 && "No free times"}
  />
  <DateCalendar
    data-testid="reasons"
    {today}
    weekNumbers
    value={new Date(2026, 11, 10)}
    isDateDisabled={(date) => date.getDate() > 17 && "Year-end freeze"}
  />
  <DateCalendar data-testid="plain" {today} month={new Date(2026, 10, 1)} />
</div>

<style>
  .calendars {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: 2rem;
    padding: 1rem;
  }
</style>
