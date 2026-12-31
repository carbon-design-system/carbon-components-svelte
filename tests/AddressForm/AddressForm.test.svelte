<script lang="ts">
  import AddressForm from "carbon-components-svelte/AddressForm/AddressForm.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<AddressForm>;

  export let value: Props["value"] = {};
  export let onChange: (value: Props["value"]) => void = () => {};
  export let onValue: (value: Props["value"]) => void = () => {};

  $: onValue(value);
</script>

<form>
  <AddressForm
    id="address"
    bind:value
    {...$$restProps}
    on:change={({ detail }) => onChange(detail)}
  />
  <button type="reset">Reset</button>
</form>
