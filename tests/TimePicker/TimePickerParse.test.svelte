<script lang="ts">
  import TimePicker from "carbon-components-svelte/TimePicker/TimePicker.svelte";

  export let starts = "02:00";
  export let ends = "";
  export let min: string | undefined = undefined;
  export let max: string | undefined = undefined;
  export let locale = "en";
  export let onChange: (values: string[]) => void = () => {};
  export let onSubmit: (data: FormData) => void = () => {};
</script>

<form
  data-testid="form"
  on:submit|preventDefault={(event) =>
    onSubmit(new FormData(event.currentTarget))}
>
  <TimePicker
    parse
    labelText="Starts"
    name="starts"
    {min}
    {max}
    {locale}
    bind:value={starts}
    on:change={() => onChange([starts, ends])}
  />
  <TimePicker
    parse
    labelText="Ends"
    after={starts}
    {locale}
    bind:value={ends}
  />
  <button type="submit">Save</button>
</form>
<output>{starts} {ends}</output>
