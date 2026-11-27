<script>
  import { TimeRangePicker } from "carbon-components-svelte";

  const now = "2026-11-06T17:30:00Z";
  const timeZone = "America/New_York";
</script>

<main style:padding="1rem">
  <div style:display="grid" style:gap="1.5rem" style:justify-items="start">
    {#each ["sm", "md", "lg"] as size (size)}
      <TimeRangePicker
        {now}
        {size}
        {timeZone}
        stepping
        refresh="auto"
        refreshInterval={60}
        value={{ from: "now-6h", to: "now" }}
      />
    {/each}
    <TimeRangePicker
      {now}
      {timeZone}
      fluid
      stepping
      refresh="auto"
      refreshInterval={10}
      value={{ from: "now-6h", to: "now" }}
    />
    <TimeRangePicker {now} {timeZone} refresh="button" />
    <TimeRangePicker
      {now}
      {timeZone}
      stepping
      refresh="auto"
      refreshInterval={10}
      value={{ from: "2026-11-05T14:00:00Z", to: "2026-11-06T10:30:00Z" }}
    />
    <TimeRangePicker {now} {timeZone} stepping refresh="auto" disabled />
  </div>
</main>
