<script>
  import { DateTimePicker, FormRow } from "carbon-components-svelte";

  let starts = "2026-12-12T23:00";
  let ends = "2026-12-13T02:30";
</script>

<FormRow>
  <DateTimePicker labelText="Starts" bind:value={starts} />
  <DateTimePicker labelText="Ends" after={starts} bind:value={ends} />
</FormRow>
