<script>
  import { NumberRangeInput, Stack } from "carbon-components-svelte";

  let value = [100, null];
  let valid = true;
</script>

<Stack gap={5}>
  <NumberRangeInput
    labelText="Price"
    min={0}
    max={1000}
    bind:value
    bind:valid
  />
  <p>value: {JSON.stringify(value)}, valid: {valid}</p>
</Stack>
