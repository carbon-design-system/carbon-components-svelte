<script lang="ts">
  import NumberRangeInput from "carbon-components-svelte/NumberRangeInput/NumberRangeInput.svelte";
</script>

<form data-testid="form">
  <NumberRangeInput
    labelText="Price"
    minName="lo"
    maxName="hi"
    {...$$restProps}
  />
  <button type="reset">Reset</button>
</form>
