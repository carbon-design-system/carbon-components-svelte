<script>
  import { NumberRangeInput, Stack } from "carbon-components-svelte";
</script>

<Stack gap={7}>
  <NumberRangeInput
    labelText="Port range"
    helperText="Ports from 1 to 65535. Both ends are required."
    min={1}
    max={65535}
    allowOpen={false}
    separator="to"
    hideSteppers={false}
    value={[8000, 8100]}
  />

  <NumberRangeInput
    labelText="Memory"
    helperText="Leave an end empty for no limit."
    min={1}
    max={64}
    locale="en-US"
    formatOptions={{ style: "unit", unit: "gigabyte" }}
    hideInputLabels
    separator="to"
    value={[2, 8]}
  />
</Stack>
