<script lang="ts">
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let form: FormStore<{ phones: Array<{ number: string }> }>;
  export let index: number;

  $: number = form.field(`phones.${index}.number`);
</script>

<TextInput
  labelText="Phone {index + 1}"
  bind:value={$number.value}
  {...$number.props}
/>
<button type="button" on:click={() => form.remove("phones", index)}>
  Remove {index + 1}
</button>
<button type="button" on:click={() => form.move("phones", index, 0)}>
  Move {index + 1} up
</button>
