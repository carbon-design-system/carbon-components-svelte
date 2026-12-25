<script>
  import { Button, TextInput } from "carbon-components-svelte";

  /** @type {import("carbon-components-svelte/Form/create-form.js").FormStore<any>} */
  export let form;
  /** @type {number} */
  export let index;

  $: number = form.field(`phones.${index}.number`);
</script>

<div style:display="flex" style:align-items="end">
  <TextInput
    labelText="Phone {index + 1}"
    bind:value={$number.value}
    {...$number.props}
  />
  <Button
    kind="ghost"
    size="field"
    on:click={() => form.remove("phones", index)}
  >
    Remove phone {index + 1}
  </Button>
</div>
