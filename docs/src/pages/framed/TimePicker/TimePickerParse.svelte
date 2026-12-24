<script>
  import { TimePicker } from "carbon-components-svelte";

  let value = "09:00";
</script>

<TimePicker parse labelText="Backup starts" bind:value />

<p>Value: {value || "none"}</p>
