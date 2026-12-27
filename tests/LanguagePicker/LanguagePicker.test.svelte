<script lang="ts">
  import LanguagePicker from "carbon-components-svelte/LanguagePicker/LanguagePicker.svelte";

  export let value = "";
  export let onChange: (detail: unknown) => void = () => {};
</script>

<LanguagePicker
  bind:value
  labelText="Language"
  {...$$restProps}
  on:change={(event) => onChange(event.detail)}
/>
<output data-testid="bound">{value}</output>
