<script lang="ts">
  import {
    Dropdown,
    Select,
    SelectItem,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  const regions = [
    { id: "us-east", text: "US East" },
    { id: "eu-west", text: "EU West" },
  ];
</script>

<Stack gap={6}>
  <TextInput
    data-testid="text-input"
    labelText="City"
    value="Boston"
    helperText="Where the account is billed"
    changed
    originalText="Austin"
  />
  <TextInput
    data-testid="text-input-unchanged"
    labelText="Account owner"
    value="Ada Lovelace"
  />
  <Select
    data-testid="select"
    labelText="Plan"
    selected="enterprise"
    changed
    originalText="Standard"
  >
    <SelectItem value="standard" text="Standard" />
    <SelectItem value="enterprise" text="Enterprise" />
  </Select>
  <div data-testid="dropdown">
    <Dropdown
      labelText="Region"
      items={regions}
      selectedId="eu-west"
      changed
      originalText="US East"
    />
  </div>
</Stack>
