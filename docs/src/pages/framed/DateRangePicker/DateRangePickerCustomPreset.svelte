<script>
  import { datePresets, DateRangePicker } from "carbon-components-svelte";

  /** @type {import("carbon-components-svelte/src/DateRangePicker/date-presets.js").DateRangePreset[]} */
  const presets = [
    { id: "next-14", label: "Next 14 days", value: datePresets.nextDays(14) },
    {
      id: "sprint",
      label: "Next sprint",
      value: ({ today }) => {
        const monday = new Date(today);
        monday.setDate(today.getDate() + ((8 - today.getDay()) % 7 || 7));
        const friday = new Date(monday);
        friday.setDate(monday.getDate() + 11);
        return [monday, friday];
      },
    },
  ];
</script>

<DateRangePicker
  labelText="Schedule"
  {presets}
  value={{ preset: "sprint" }}
  minDate={new Date()}
/>
