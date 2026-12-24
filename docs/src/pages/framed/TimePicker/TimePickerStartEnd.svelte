<script>
  import { Stack, TimePicker } from "carbon-components-svelte";

  let starts = "02:00";
  let ends = "03:30";
</script>

<Stack orientation="horizontal" gap={5}>
  <TimePicker parse labelText="Starts" bind:value={starts} />
  <TimePicker parse labelText="Ends" after={starts} bind:value={ends} />
</Stack>
