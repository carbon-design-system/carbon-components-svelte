<script>
  import { datePresets, DateRangePicker } from "carbon-components-svelte";

  const presets = [
    { id: "today", label: "Today", value: datePresets.today },
    { id: "last-7", label: "Last 7 days", value: datePresets.lastDays(7) },
    { id: "last-30", label: "Last 30 days", value: datePresets.lastDays(30) },
    { id: "month", label: "This month", value: datePresets.thisMonth },
    { id: "last-month", label: "Last month", value: datePresets.lastMonth },
  ];

  let value = { preset: "last-30" };
  let dates;
</script>

<DateRangePicker
  labelText="Period"
  {presets}
  maxDate={new Date()}
  bind:value
  bind:dates
/>

<p>
  <strong>Value:</strong>
  {JSON.stringify(value)}
</p>
<p>
  <strong>Days:</strong>
  {dates?.from.toDateString()} to {dates?.to.toDateString()}
</p>

<style>
  p {
    margin-top: var(--cds-spacing-05);
  }
</style>
