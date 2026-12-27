<script lang="ts">
  import Meter from "carbon-components-svelte/Meter/Meter.svelte";
</script>

<Meter labelText="Storage" value={50} max={100} hideLabel>
  <strong slot="valueChildren">50 of 100</strong>
</Meter>
