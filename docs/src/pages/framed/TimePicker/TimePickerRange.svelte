<script>
  import { TimePicker } from "carbon-components-svelte";

  let value = "14:00";
</script>

<TimePicker
  parse
  labelText="Maintenance starts"
  min="20:00"
  max="04:00"
  rangeInvalidText={({ min }) => `Dallas is open until ${min}`}
  bind:value
/>
