<script>
  import { TimeRangePicker } from "carbon-components-svelte";

  let refreshInterval = 60;
</script>

<TimeRangePicker fluid stepping refresh="auto" bind:refreshInterval />
