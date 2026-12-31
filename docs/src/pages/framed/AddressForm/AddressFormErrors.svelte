<script>
  import {
    AddressForm,
    Button,
    Stack,
    validateAddress,
  } from "carbon-components-svelte";

  let value = { country: "US", locality: "Norfolk", postalCode: "2351" };
  let checked = false;

  $: errors = checked ? validateAddress(value) : {};
</script>

<form novalidate on:submit|preventDefault={() => (checked = true)}>
  <Stack gap={7}>
    <AddressForm {errors} bind:value />
    <div>
      <Button type="submit">Check address</Button>
    </div>
  </Stack>
</form>
