<script lang="ts">
  import AddressForm from "carbon-components-svelte/AddressForm/AddressForm.svelte";
  import type { AddressValue } from "carbon-components-svelte/AddressForm/address-format.js";
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";

  export let form: FormStore<{ address: AddressValue }>;

  const address = form.field("address");
</script>

<form use:form.node>
  <AddressForm
    id={$address.props.id}
    errors={$address.errors}
    bind:value={$address.value}
  />
  <button type="submit">Save</button>
</form>
