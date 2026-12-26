<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import type { ComponentProps } from "svelte";

  export let size: ComponentProps<Button>["size"] = undefined;
</script>

<Button data-testid="text" {size} secondaryLabel="€158, 6 min to clean">
  Open box
</Button>
<Button data-testid="slot" href="#trip">
  Book trip
  <time slot="secondaryChildren" datetime="2026-12-28">Dec 28</time>
</Button>
<Button
  data-testid="icon-only"
  icon={Add}
  iconDescription="Add item"
  secondaryLabel="€158"
/>
