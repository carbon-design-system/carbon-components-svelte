<script lang="ts">
  import { TimezonePicker } from "carbon-components-svelte";

  const winter = new Date("2026-12-02T13:10:00Z");
  const summer = new Date("2026-07-02T13:10:00Z");
</script>

<div
  style="display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 22rem)); gap: 1.5rem; min-height: 24rem; align-content: start; padding: 1rem;"
>
  <TimezonePicker
    labelText="Time zone"
    showOffset
    date={winter}
    value="Europe/Berlin"
  />
  <TimezonePicker
    labelText="Time zone in July"
    showOffset
    date={summer}
    value="Europe/Berlin"
  />
</div>
