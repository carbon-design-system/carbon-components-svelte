<script>
  import { datePresets, DateRangePicker } from "carbon-components-svelte";

  const presets = [
    { id: "last-7", label: "Last 7 days", value: datePresets.lastDays(7) },
    { id: "last-30", label: "Last 30 days", value: datePresets.lastDays(30) },
    { id: "quarter", label: "This quarter", value: datePresets.thisQuarter },
  ];
</script>

<DateRangePicker
  labelText="Period"
  comparable
  compare
  {presets}
  value={{ preset: "last-7" }}
  maxDate={new Date()}
  on:change={({ detail }) => {
    console.log(detail.from, detail.to, detail.before);
  }}
/>
