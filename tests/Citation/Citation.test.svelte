<script lang="ts">
  import Citation from "carbon-components-svelte/Citation/Citation.svelte";
  import type { ComponentProps } from "svelte";

  export let active: ComponentProps<Citation>["active"] = null;
  export let sources: ComponentProps<Citation>["sources"] = [2, 3];
</script>

<Citation
  bind:active
  {sources}
  labelText={(source) => `Source ${source}, runbook`}
>
  A pod may use 8 GiB.
  <svelte:fragment slot="card" let:source>Text of {source}</svelte:fragment>
</Citation>
<output data-testid="active">{active ?? "none"}</output>
