<script lang="ts">
  import Search from "carbon-components-svelte/Search/Search.svelte";
  import type { ComponentProps } from "svelte";

  export let size: ComponentProps<Search>["size"] = undefined;
  export let fluid = false;
  export let value = "";
  export let loading = false;
  export let loadingDelay = 0;
  export let readonly = false;
  export let hideLabel = false;
  export let onClear: () => void = () => {};
</script>

<Search
  bind:value
  {size}
  {fluid}
  {loading}
  {loadingDelay}
  {readonly}
  {hideLabel}
  labelText="Default search"
  placeholder="Search"
  closeButtonLabelText="Clear value"
  on:clear={onClear}
/>

<Search disabled labelText="Disabled search" placeholder="Search disabled..." />
