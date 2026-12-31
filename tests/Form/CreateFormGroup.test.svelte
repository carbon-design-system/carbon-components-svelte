<script lang="ts">
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let form: FormStore<{ address: { street: string; city: string } }>;

  const address = form.field("address");
</script>

<form use:form.node>
  <TextInput
    id="{$address.props.id}-street"
    labelText="Street"
    value={$address.value.street}
    invalid={!!$address.errors.street}
    invalidText={$address.errors.street}
  />
  <TextInput
    id="{$address.props.id}-city"
    labelText="City"
    value={$address.value.city}
    on:input={({ detail }) =>
      form.setValue("address", { ...$address.value, city: detail })}
    invalid={!!$address.errors.city}
    invalidText={$address.errors.city}
  />
</form>
