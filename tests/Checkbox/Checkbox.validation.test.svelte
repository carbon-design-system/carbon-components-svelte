<script lang="ts">
  import Checkbox from "carbon-components-svelte/Checkbox/Checkbox.svelte";

  export let invalid = false;
  export let warn = false;
  export let warnText = "Warning checkbox";
  export let disabled = false;
  export let readonly = false;
</script>

<Checkbox
  {invalid}
  {warn}
  {warnText}
  {disabled}
  {readonly}
  labelText="Validation checkbox"
  data-testid="checkbox"
/>
