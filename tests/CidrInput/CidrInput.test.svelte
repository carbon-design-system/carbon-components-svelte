<svelte:options accessors />

<script lang="ts">
  import CidrInput from "carbon-components-svelte/CidrInput/CidrInput.svelte";
  import type { ComponentProps } from "svelte";

  export let value: ComponentProps<CidrInput>["value"] = "";
  export let valid = true;
  export let labelText = "Subnet";
  export let onInput: (detail: unknown) => void = () => {};
  export let onChange: (detail: unknown) => void = () => {};
</script>

<form data-testid="form">
  <CidrInput
    bind:value
    bind:valid
    {labelText}
    {...$$restProps}
    on:input={(event) => onInput(event.detail)}
    on:change={(event) => onChange(event.detail)}
  />
</form>
