<script>
  import { TimeRangePicker } from "carbon-components-svelte";

  let value = { from: "now-6h", to: "now" };
</script>

<TimeRangePicker stepping bind:value />
