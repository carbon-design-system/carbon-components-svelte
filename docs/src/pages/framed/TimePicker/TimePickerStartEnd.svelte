<script>
  import { Stack, TimePicker } from "carbon-components-svelte";

  let starts = "02:00";
</script>

<Stack orientation="horizontal" gap={5}>
  <TimePicker parse labelText="Starts" bind:value={starts} />
  <TimePicker parse labelText="Ends" after={starts} value="03:30" />
</Stack>
