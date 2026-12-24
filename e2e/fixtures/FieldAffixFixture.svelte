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
  const sizes = ["xs", "sm", "md", "xl"] as const;
  if (rtl) document.documentElement.dir = "rtl";
</script>

<div
  data-testid="affixes"
  style:display="grid"
  style:grid-template-columns="repeat(auto-fill, 16rem)"
  style:gap="1.5rem 1rem"
  style:align-items="start"
  style:padding="1rem"
>
  {#if params.has("fluid")}
    <TextInput
      fluid
      labelText="Address"
      value="northwind"
      suffix=".example.com"
    />
    <NumberInput
      fluid
      labelText="Budget"
      value={48200}
      prefix="$"
      suffix="USD"
    />
    <NumberInput
      fluid
      hideSteppers
      invalid
      invalidText="Enter 1 to 3600"
      labelText="Timeout"
      value={0}
      suffix="seconds"
    />
    <TextInput
      fluid
      readonly
      labelText="Folder"
      value="reports"
      suffix=".zip"
    />
    <TextInput
      fluid
      warn
      warnText="Already in use"
      labelText="Path"
      value="team"
      prefix="example.com/"
    />
    <NumberInput fluid disabled labelText="Share" value={40} suffix="%">
      <AILabel slot="decorator" />
    </NumberInput>
  {:else if params.has("sizes")}
    {#each sizes as size (size)}
      <TextInput
        {size}
        labelText="Address"
        value="shop"
        prefix="https://"
        suffix=".com"
      />
      <NumberInput {size} invalid labelText="Disk" value={250} suffix="GiB" />
      <NumberInput
        {size}
        hideSteppers
        warn
        labelText="Disk"
        value={250}
        suffix="GiB"
      />
    {/each}
  {:else}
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
    <InputGroup legendText="Disk">
      <NumberInput hideLabel hideSteppers labelText="Size" value={250} />
      <Select hideLabel labelText="Unit" selected="GiB">
        <SelectItem value="GiB" />
        <SelectItem value="TiB" />
      </Select>
    </InputGroup>
  {/if}
</div>
