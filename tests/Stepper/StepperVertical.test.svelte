<svelte:options accessors />

<script lang="ts">
  import { createForm } from "carbon-components-svelte/Form/create-form.js";
  import Stepper from "carbon-components-svelte/Stepper/Stepper.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import type { ComponentProps } from "svelte";

  export let steps = ["Company", "Account", "User", "Check"];
  export let currentIndex = 0;
  export let reachedIndex = 0;
  export let submitted = false;
  export let nextDisabled = false;
  export let initialValues = { name: "", account: "", user: "" };
  export let send: (values: object) => unknown = () => {};
  export let validate: ComponentProps<Stepper>["validate"] = undefined;
  export let beforeHeading = false;
  export let changes: number[] = [];

  const FIELDS: (keyof typeof initialValues)[] = ["name", "account", "user"];
  const form = createForm({
    initialValues,
    required: {
      name: "Enter a name.",
      account: "Enter an account.",
      user: "Enter a user.",
    },
    submit: (values) => send(values) as undefined,
  });
  const { errors } = form;
  const name = form.field("name");
  const account = form.field("account");
  const user = form.field("user");

  $: invalidSteps = FIELDS.flatMap((key, i) => ($errors[key] ? [i] : []));
</script>

<Stepper
  vertical
  {steps}
  bind:currentIndex
  bind:reachedIndex
  bind:submitted
  {nextDisabled}
  {invalidSteps}
  actions={[form.node]}
  validate={validate ??
    ((index) => form.validate(FIELDS[index] ? [FIELDS[index]] : undefined))}
  submit={form.submit}
  submitText="Open"
  on:change={(event) => (changes = [...changes, event.detail])}
  let:currentIndex={at}
  let:submitted={done}
  let:change
>
  {#if beforeHeading}
    <input aria-label="Before" />
  {/if}
  {#if done}
    <h1>Open now</h1>
    <button
      type="button"
      on:click={() => {
        currentIndex = 0;
        submitted = false;
      }}
    >
      Start again
    </button>
  {:else}
    <h1>{steps[at]} step</h1>
    {#if at === 0}
      <TextInput {...$name.props} labelText="Name" bind:value={$name.value} />
    {:else if at === 1}
      <TextInput
        {...$account.props}
        labelText="Account number"
        bind:value={$account.value}
      />
    {:else if at === 2}
      <TextInput
        {...$user.props}
        labelText="User name"
        bind:value={$user.value}
      />
    {:else}
      {#each FIELDS as key, i (key)}
        <button type="button" on:click={() => change(i)}>Change {key}</button>
      {/each}
    {/if}
  {/if}
</Stepper>
