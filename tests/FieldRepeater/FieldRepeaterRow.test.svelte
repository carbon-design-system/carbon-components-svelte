<script lang="ts">
  import type { FormStore } from "carbon-components-svelte/Form/create-form";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let form: FormStore<{ people: { mail: string }[] }>;
  export let index: number;

  $: mail = form.field(`people.${index}.mail`);
</script>

<TextInput labelText="Email" bind:value={$mail.value} {...$mail.props} />
