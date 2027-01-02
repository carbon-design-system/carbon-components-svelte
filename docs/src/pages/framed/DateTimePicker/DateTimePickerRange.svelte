<script>
  import { DateTimePicker } from "carbon-components-svelte";

  let value = "2026-12-10T09:00";
</script>

<DateTimePicker
  labelText="Send the notice"
  min="2026-12-07T08:00"
  max="2026-12-11T18:00"
  rangeInvalidText={({ max }) => `Send it until ${max}`}
  bind:value
/>
