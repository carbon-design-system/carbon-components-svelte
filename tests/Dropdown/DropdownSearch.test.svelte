<script lang="ts">
  import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
  import type { ComponentProps } from "svelte";

  export let items: ComponentProps<Dropdown>["items"];
  export let selectedId: ComponentProps<Dropdown>["selectedId"];
  export let onselect: (detail: unknown) => void;
  export let onclose: (detail: unknown) => void;
</script>

<Dropdown
  {items}
  {selectedId}
  {...$$restProps}
  on:select={(e) => onselect(e.detail)}
  on:close={(e) => onclose(e.detail)}
/>
