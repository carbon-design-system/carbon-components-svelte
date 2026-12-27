<script lang="ts">
  import RadioButton from "carbon-components-svelte/RadioButton/RadioButton.svelte";

  export let small = false;
  export let large = false;
  export let readonly = false;
</script>

<form data-testid="form">
  <RadioButton
    bind:checked={small}
    {readonly}
    name="size"
    value="small"
    labelText="Small"
  />
  <RadioButton
    bind:checked={large}
    {readonly}
    name="size"
    value="large"
    labelText="Large"
  />
</form>
<p data-testid="bound">{small}-{large}</p>
