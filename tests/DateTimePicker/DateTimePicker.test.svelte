<svelte:options accessors />

<script lang="ts">
  import DateTimePicker from "carbon-components-svelte/DateTimePicker/DateTimePicker.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let after: string | undefined = undefined;
  export let locale: string | undefined = undefined;
  export let props: Partial<ComponentProps<DateTimePicker>> = {};
  export let onchange: (value: string) => void = () => {};
  export let onsubmit: (data: FormData) => void = () => {};
</script>

<form
  data-testid="form"
  on:submit|preventDefault={({ currentTarget }) =>
    onsubmit(new FormData(currentTarget))}
>
  <DateTimePicker
    id="ends"
    labelText="Ends"
    {...props}
    {locale}
    {after}
    bind:value
    on:change={({ detail }) => onchange(detail)}
  />
  <button type="submit">Save</button>
</form>
