<script>
  import {
    Box,
    InputGroup,
    NumberInput,
    Select,
    SelectItem,
  } from "carbon-components-svelte";

  let value = 48200.5;
  let currency = "EUR";
</script>

<InputGroup legendText="Reserve">
  <NumberInput
    hideLabel
    hideSteppers
    labelText="Amount"
    {currency}
    bind:value
  />
  <Box width="6rem">
    <Select hideLabel labelText="Currency" bind:selected={currency}>
      <SelectItem value="EUR" />
      <SelectItem value="USD" />
      <SelectItem value="JPY" />
      <SelectItem value="KWD" />
    </Select>
  </Box>
</InputGroup>
