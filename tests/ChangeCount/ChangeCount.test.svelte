<script lang="ts">
  import ChangeCount from "carbon-components-svelte/ChangeCount/ChangeCount.svelte";
  import type { ComponentProps } from "svelte";

  export let count: ComponentProps<ChangeCount> = {};
</script>

<ChangeCount data-testid="count" {...count}>Renamed</ChangeCount>
