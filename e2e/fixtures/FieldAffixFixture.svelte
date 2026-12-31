<script lang="ts">
  import {
    AILabel,
    InputGroup,
    NumberInput,
    Select,
    SelectItem,
    TextInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const rtl = params.has("rtl");
  if (rtl) document.documentElement.dir = "rtl";

  let currency = "EUR";
</script>

<div
  data-testid="affixes"
  style:display="grid"
  style:grid-template-columns="repeat(auto-fill, 16rem)"
  style:gap="1.5rem 1rem"
  style:align-items="start"
  style:padding="1rem"
>
  <TextInput labelText="Address" value="northwind" suffix=".example.com" />
  <TextInput labelText="Path" placeholder="team" prefix="example.com/" />
  <TextInput
    invalid
    invalidText="Already in use"
    labelText="Address"
    value="shop"
    suffix=".example.com"
  />
  <NumberInput hideSteppers labelText="Discount" value={12.5} suffix="%" />
  <NumberInput
    hideSteppers
    labelText="Timeout"
    value={30}
    helperText="1 to 3600"
    suffix="seconds"
  />
  <NumberInput
    hideSteppers
    invalid
    invalidText="Enter 1 to 3600"
    labelText="Limit"
    value={0}
    suffix="seconds"
  />
  <NumberInput labelText="Budget" value={48200} prefix="$" />
  <NumberInput labelText="Memory" value={16} suffix="GiB" />
  <NumberInput invalid labelText="Weight" value={70} suffix="kg" />
  <NumberInput readonly hideSteppers labelText="Used" value={64} suffix="%" />
  <TextInput readonly labelText="Folder" value="reports" suffix=".zip" />
  <TextInput disabled labelText="File" value="notes" suffix=".md" />
  <NumberInput invalid labelText="Forecast" value={120} suffix="kWh">
    <AILabel slot="decorator" />
  </NumberInput>
  <TextInput warn labelText="Name" value="draft" suffix=".txt">
    <AILabel slot="decorator" />
  </TextInput>
  <NumberInput hideSteppers currency="EUR" labelText="Cap" value={48200.5} />
  <NumberInput
    hideSteppers
    currency="EUR"
    invalidText="Enter at most €10,000.00"
    labelText="Payment"
    max={10000}
    value={12500}
  />
  <NumberInput currency="EUR" invalid labelText="Fee" value={48200.5} />
  <NumberInput
    hideSteppers
    currency="EUR"
    labelText="Betrag"
    locale="de-DE"
    value={48200.5}
  />
  <NumberInput
    readonly
    hideSteppers
    currency="JPY"
    labelText="Total"
    value={48200}
  />
  <NumberInput invalid currency="CHF" labelText="Rent" size="sm" value={1850}>
    <AILabel slot="decorator" />
  </NumberInput>
  <InputGroup legendText="Transfer">
    <NumberInput
      hideLabel
      hideSteppers
      {currency}
      labelText="Amount"
      value={250}
    />
    <Select hideLabel labelText="Currency" bind:selected={currency}>
      <SelectItem value="EUR" />
      <SelectItem value="USD" />
      <SelectItem value="JPY" />
    </Select>
  </InputGroup>
  <InputGroup legendText="Disk">
    <NumberInput hideLabel hideSteppers labelText="Size" value={250} />
    <Select hideLabel labelText="Unit" selected="GiB">
      <SelectItem value="GiB" />
      <SelectItem value="TiB" />
    </Select>
  </InputGroup>
</div>
