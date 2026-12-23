<script lang="ts">
  import type { ComponentType } from "svelte";

  export let component: unknown;
  export let props: Record<string, unknown> = {};

  let item: string | null = null;

  $: Dialog = component as ComponentType;

  function clear() {
    item = null;
  }
</script>

<button type="button" on:click={() => (item = "PO-48211")}>Show</button>

<!-- A spread `open` doesn't reproduce the bug this guards. -->
<svelte:component
  this={Dialog}
  {...props}
  open={item !== null}
  on:close={clear}
  on:cancel={clear}
  on:confirm={clear}
  on:click:outside={clear}
>
  <button type="button">Inside</button>
</svelte:component>
