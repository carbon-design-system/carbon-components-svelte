<script lang="ts">
  import ActivityLanes from "carbon-components-svelte/viz/ActivityLanes/ActivityLanes.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<ActivityLanes>;

  export let lanes: Props["lanes"];
  export let events: Props["events"];
  export let onselect: (event: unknown) => void = () => {};
</script>

<ActivityLanes
  {lanes}
  {events}
  {...$$restProps}
  on:select={(e) => onselect(e.detail.event)}
/>
