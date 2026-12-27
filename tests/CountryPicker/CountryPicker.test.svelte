<script lang="ts">
  import CountryPicker from "carbon-components-svelte/CountryPicker/CountryPicker.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let flag: ComponentProps<CountryPicker>["flag"] = "none";
  export let onChange: (detail: unknown) => void = () => {};
</script>

<CountryPicker
  bind:value
  {flag}
  labelText="Country"
  {...$$restProps}
  on:change={(event) => onChange(event.detail)}
/>
<output data-testid="bound">{value}</output>
