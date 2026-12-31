<script lang="ts">
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";
  import SaveBar from "carbon-components-svelte/SaveBar/SaveBar.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import type { ComponentProps } from "svelte";

  export let form: FormStore<{ name: string; city: string }>;
  /** Put the bar after the form instead of in it. */
  export let outside = false;
  export let bar: ComponentProps<SaveBar> = {};
  export let onDiscard: (event: CustomEvent<null>) => void = () => {};
  export let onSubmit: () => void = () => {};

  const name = form.field("name");
  const city = form.field("city");
</script>

<main>
  <h1>Settings</h1>
  <form use:form.node on:submit={onSubmit}>
    <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
    <TextInput labelText="City" bind:value={$city.value} {...$city.props} />
    {#if !outside}
      <SaveBar {form} {...bar} on:discard={onDiscard} />
    {/if}
  </form>
  {#if outside}
    <SaveBar {form} {...bar} on:discard={onDiscard} />
  {/if}
</main>
