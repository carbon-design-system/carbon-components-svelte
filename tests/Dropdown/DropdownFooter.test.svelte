<script lang="ts">
  import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
  import type { ComponentProps } from "svelte";

  export let items: ComponentProps<Dropdown>["items"];
  export let selectedId: ComponentProps<Dropdown>["selectedId"] = undefined;
  export let onclose: (detail: unknown) => void = () => {};

  let open = false;
</script>

<Dropdown
  {items}
  {selectedId}
  {...$$restProps}
  bind:open
  on:close={(e) => onclose(e.detail)}
>
  <svelte:fragment slot="footer">
    <button type="button" on:click={() => (open = false)}>New branch</button>
    <a href="#versions">All versions</a>
  </svelte:fragment>
</Dropdown>
<button type="button">Deploy</button>
