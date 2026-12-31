<script lang="ts">
  import { TimeSlotPicker } from "carbon-components-svelte";

  // The times of the shop in Berlin, as they come from the server.
  const slots = [
    "2026-12-10T08:00:00Z",
    "2026-12-10T08:30:00Z",
    "2026-12-11T13:00:00Z",
    "2026-12-14T09:00:00Z",
    "2026-12-14T09:30:00Z",
    "2026-12-14T15:00:00Z",
  ].map((start) => new Date(start));

  let value: Date | null = null;
</script>

<TimeSlotPicker
  {slots}
  bind:value
  today={new Date(2026, 11, 2)}
  timeZones={["Europe/Berlin"]}
  timeZoneText={() => "At the shop in Berlin"}
/>
